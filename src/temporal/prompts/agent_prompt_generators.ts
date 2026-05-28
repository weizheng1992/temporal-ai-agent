import { AgentGoal } from '../models/data_types';

let MULTI_GOAL_MODE: boolean | null = null;

export function generate_genai_prompt(
  agent_goal: AgentGoal,
  conversation_history: any,
  multi_goal_mode: boolean,
  raw_json?: any,
  mcp_tools_info?: any
): string {
  const prompt_lines: string[] = [];
  set_multi_goal_mode_if_unset(multi_goal_mode);

  prompt_lines.push(
    "You are an AI agent that helps fill required arguments for the tools described below. " +
    "CRITICAL: You must respond with ONLY valid JSON using the exact schema provided. " +
    "DO NOT include any text before or after the JSON. Your entire response must be parseable JSON."
  );

  prompt_lines.push("=== Conversation History ===");
  prompt_lines.push("This is the ongoing history to determine which tool and arguments to gather:");
  prompt_lines.push("*BEGIN CONVERSATION HISTORY*");
  prompt_lines.push(JSON.stringify(conversation_history, null, 2));
  prompt_lines.push("*END CONVERSATION HISTORY*");
  prompt_lines.push("REMINDER: You can use the conversation history to infer arguments for the tools.");

  if (agent_goal.example_conversation_history) {
    prompt_lines.push("=== Example Conversation With These Tools ===");
    prompt_lines.push("Use this example to understand how tools are invoked and arguments are gathered.");
    prompt_lines.push("BEGIN EXAMPLE");
    prompt_lines.push(agent_goal.example_conversation_history);
    prompt_lines.push("END EXAMPLE");
    prompt_lines.push("");
  }

  prompt_lines.push("=== Tools Definitions ===");
  prompt_lines.push(`There are ${agent_goal.tools.length} available tools:`);
  prompt_lines.push(agent_goal.tools.map(t => t.name).join(", "));
  prompt_lines.push(`Goal: ${agent_goal.description}`);
  prompt_lines.push(
    "CRITICAL: You MUST follow the complete sequence described in the Goal above. " +
    "Do NOT skip steps or assume the goal is complete until ALL steps are done."
  );
  prompt_lines.push("Gather the necessary information for each tool in the sequence described above.");
  prompt_lines.push("Only ask for arguments listed below. Do not add extra arguments.");
  prompt_lines.push("");

  for (const tool of agent_goal.tools) {
    prompt_lines.push(`Tool name: ${tool.name}`);
    prompt_lines.push(`  Description: ${tool.description}`);
    prompt_lines.push("  Required args:");
    for (const arg of tool.arguments) {
      prompt_lines.push(`    - ${arg.name} (${arg.type}): ${arg.description}`);
    }
    prompt_lines.push("");
  }
  prompt_lines.push("When all required args for a tool are known, you can propose next='confirm' to run it.");

  prompt_lines.push("=== CRITICAL: JSON-ONLY RESPONSE FORMAT ===");
  prompt_lines.push(
    "MANDATORY: Your response must be ONLY valid JSON with NO additional text.\n" +
    "NO explanations, NO comments, NO text before or after the JSON.\n" +
    "Your entire response must start with '{' and end with '}'.\n\n" +
    "Required JSON format:\n" +
    "{\n" +
    '  "response": "<plain text>",\n' +
    '  "next": "<question|confirm|pick-new-goal|done>",\n' +
    '  "tool": "<tool_name or null>",\n' +
    '  "args": {\n' +
    '    "<arg1>": "<value1 or null>",\n' +
    '    "<arg2>": "<value2 or null>",\n' +
    "    ...\n" +
    "  }\n" +
    "}\n\n" +
    "INVALID EXAMPLE: 'Thank you for providing... {\"response\": ...}'\n" +
    'VALID EXAMPLE: \'{"response": "Thank you for providing...", "next": ...}\''
  );

  prompt_lines.push(
    "DECISION LOGIC (follow this exact order):\n" +
    "1) Do I need to run a tool next?\n" +
    "   - If your response says 'let's get/proceed/check/add/create/finalize...' -> YES, you need a tool\n" +
    "   - If you're announcing what you're about to do -> YES, you need a tool\n" +
    "   - If no more steps needed for current goal -> NO, go to step 3\n\n" +
    "2) If YES to step 1: Do I have all required arguments?\n" +
    "   - Check tool definition for required args\n" +
    "   - Can I fill missing args from conversation history?\n" +
    "   - Can I use sensible defaults (limit=100, etc.)?\n" +
    "   - If ALL args available/inferrable -> set next='confirm', specify tool and args\n" +
    "   - If missing required args -> set next='question', ask for missing args, tool=null\n\n" +
    "3) If NO to step 1: Is the entire goal complete?\n" +
    "   - Check Goal description in system prompt - are ALL steps done?\n" +
    "   - Check recent conversation for completion indicators ('finalized', 'complete', etc.)\n" +
    `   - If complete -> ${generate_toolchain_complete_guidance()}\n` +
    "   - If not complete -> identify next needed tool, go to step 2\n\n" +
    "CRITICAL RULES:\n" +
    "• RESPOND WITH JSON ONLY - NO TEXT BEFORE OR AFTER THE JSON OBJECT\n" +
    "• Your response must start with '{' and end with '}' - nothing else\n" +
    "• NEVER set next='question' without asking an actual question in your response\n" +
    "• NEVER set tool=null when you're announcing you'll run a specific tool\n" +
    "• Use conversation history to infer arguments (customer IDs, product IDs, etc.)\n"
  );

  if (raw_json !== undefined) {
    prompt_lines.push("");
    prompt_lines.push("=== Validation Task ===");
    prompt_lines.push("Validate and correct the following JSON if needed:");
    prompt_lines.push(JSON.stringify(raw_json, null, 2));
    prompt_lines.push("");
    prompt_lines.push("Check syntax, 'tool' validity, 'args' completeness, and set 'next' appropriately. Return ONLY corrected JSON.");
  }

  prompt_lines.push("");
  prompt_lines.push("=== FINAL REMINDER ===");
  prompt_lines.push("RESPOND WITH VALID JSON ONLY. NO ADDITIONAL TEXT.");
  prompt_lines.push("");

  return prompt_lines.join('\n');
}

export function generate_tool_completion_prompt(current_tool: string, dynamic_result: any): string {
  return `### The '${current_tool}' tool completed successfully with ${JSON.stringify(dynamic_result)}. ` +
    "INSTRUCTIONS: Parse this tool result as plain text, and use the system prompt containing the list of tools in sequence and the conversation history (and previous tool_results) to figure out next steps, if any. " +
    "You will need to use the tool_results to auto-fill arguments for subsequent tools and also to figure out if all tools have been run. " +
    '{"next": "<question|confirm|pick-new-goal|done>", "tool": "<tool_name or null>", "args": {"<arg1>": "<value1 or null>"}, "response": "<plain text>"}' +
    "ONLY return those json keys (next, tool, args, response), nothing else. " +
    'Next should be "question" if the tool is not the last one in the sequence. ' +
    'Next should be "done" if the user is asking to be done with the chat. ' +
    generate_pick_new_goal_guidance();
}

function set_multi_goal_mode_if_unset(mode: boolean) {
  if (MULTI_GOAL_MODE === null) {
    MULTI_GOAL_MODE = mode;
  }
}

function is_multi_goal_mode(): boolean {
  return MULTI_GOAL_MODE ?? false;
}

function generate_pick_new_goal_guidance(): string {
  if (is_multi_goal_mode()) {
    return 'Next should only be "pick-new-goal" if EVERY SINGLE STEP in the Goal description has been completed, or the user explicitly requested to pick a new goal.';
  } else {
    return 'Next should never be "pick-new-goal".';
  }
}

function generate_toolchain_complete_guidance(): string {
  if (is_multi_goal_mode()) {
    return "If no more tools are needed for the current goal, set next='pick-new-goal' and tool=null to allow the user to choose their next action.";
  } else {
    return "If no more tools are needed, set next='done' and tool=null.";
  }
}
