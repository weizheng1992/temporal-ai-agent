import { AgentGoal, ToolDefinition } from '../models/data_types';

const starter_prompt_generic = "Welcome me, give me a description of what you can do, then ask me for the details you need to do your job.";

const current_pto_tool: ToolDefinition = {
    name: "CurrentPTO",
    description: "Find how much PTO a user currently has accrued. Returns the number of hours and (calculated) number of days of PTO. ",
    arguments: [
        {
            name: "email",
            type: "string",
            description: "email address of user",
        },
    ],
};

const future_pto_calc_tool: ToolDefinition = {
    name: "FuturePTOCalc",
    description: "Calculate if the user will have enough PTO as of their proposed date to accommodate the request. The proposed start and end dates should be in the future. Returns a boolean enough_pto and how many hours of PTO they will have remaining if they take the proposed dates. ",
    arguments: [
        {
            name: "start_date",
            type: "string",
            description: "Start date of proposed PTO, sent in the form yyyy-mm-dd",
        },
        {
            name: "end_date",
            type: "string",
            description: "End date of proposed PTO, sent in the form yyyy-mm-dd",
        },
        {
            name: "email",
            type: "string",
            description: "email address of user",
        },
    ],
};

const book_pto_tool: ToolDefinition = {
    name: "BookPTO",
    description: "Book PTO start and end date. Either 1) makes calendar item, or 2) sends calendar invite to self and boss? Returns a success indicator. ",
    arguments: [
        {
            name: "start_date",
            type: "string",
            description: "Start date of proposed PTO, sent in the form yyyy-mm-dd",
        },
        {
            name: "end_date",
            type: "string",
            description: "End date of proposed PTO, sent in the form yyyy-mm-dd",
        },
        {
            name: "email",
            type: "string",
            description: "Email address of user, used to look up current PTO",
        },
        {
            name: "userConfirmation",
            type: "string",
            description: "Indication of user's desire to book PTO",
        },
    ],
};

const paycheck_bank_integration_status_check: ToolDefinition = {
    name: "CheckPayBankStatus",
    description: "Check status of Bank Integration for Paychecks. Returns the status of the bank integration, connected or disconnected. ",
    arguments: [
        {
            name: "email",
            type: "string",
            description: "email address of user",
        },
    ],
};

export const goal_hr_schedule_pto: AgentGoal = {
    id: "goal_hr_schedule_pto",
    category_tag: "hr",
    agent_name: "Schedule PTO",
    agent_friendly_description: "Schedule PTO based on your available PTO.",
    tools: [
        current_pto_tool,
        future_pto_calc_tool,
        book_pto_tool,
    ],
    description: "The user wants to schedule paid time off (PTO) after today's date. To assist with that goal, help the user gather args for these tools in order: " +
    "1. CurrentPTO: Tell the user how much PTO they currently have " +
    "2. FuturePTOCalc: Tell the user how much PTO they will have as of the prospective future date " +
    "3. BookPTO: Book PTO after user types 'yes'",
    starter_prompt: starter_prompt_generic,
    example_conversation_history: [
            "user: I'd like to schedule some time off",
            "agent: Sure! Let's start by determining how much PTO you currently have. May I have your email address?",
            "user: bob.johnson@emailzzz.com",
            "agent: Great! I can tell you how much PTO you currently have accrued.",
            "user_confirmed_tool_run: <user clicks confirm on CurrentPTO tool>",
            "tool_result: { 'num_hours': 400, 'num_days': 50 }",
            "agent: You have 400 hours, or 50 days, of PTO available. What dates would you like to take your time off? ",
            "user: Dec 1 through Dec 5",
            "agent: Let's check if you'll have enough PTO accrued by Dec 1 of this year to accomodate that.",
            "user_confirmed_tool_run: <user clicks confirm on FuturePTO tool>",
            'tool_result: {"enough_pto": True, "pto_hrs_remaining_after": 410}',
            "agent: You do in fact have enough PTO to accommodate that, and will have 410 hours remaining after you come back. Do you want to book the PTO? ",
            "user: yes ",
            "user_confirmed_tool_run: <user clicks confirm on BookPTO tool>",
            'tool_result: { "status": "success" }',
            "agent: PTO successfully booked! ",
        ].join('\n ')
};

export const goal_hr_check_pto: AgentGoal = {
    id: "goal_hr_check_pto",
    category_tag: "hr",
    agent_name: "Check PTO Amount",
    agent_friendly_description: "Check your available PTO.",
    tools: [
        current_pto_tool,
    ],
    description: "The user wants to check their paid time off (PTO) after today's date. To assist with that goal, help the user gather args for these tools in order: " +
    "1. CurrentPTO: Tell the user how much PTO they currently have ",
    starter_prompt: starter_prompt_generic,
    example_conversation_history: [
            "user: I'd like to check my time off amounts at the current time",
            "agent: Sure! I can help you out with that. May I have your email address?",
            "user: bob.johnson@emailzzz.com",
            "agent: Great! I can tell you how much PTO you currently have accrued.",
            "user_confirmed_tool_run: <user clicks confirm on CurrentPTO tool>",
            "tool_result: { 'num_hours': 400, 'num_days': 50 }",
            "agent: You have 400 hours, or 50 days, of PTO available.",
        ].join('\n ')
};

export const goal_hr_check_paycheck_bank_integration_status: AgentGoal = {
    id: "goal_hr_check_paycheck_bank_integration_status",
    category_tag: "hr",
    agent_name: "Check paycheck deposit status",
    agent_friendly_description: "Check your integration between your employer and your financial institution.",
    tools: [
        paycheck_bank_integration_status_check,
    ],
    description: "The user wants to check their bank integration used to deposit their paycheck. To assist with that goal, help the user gather args for these tools in order: " +
    "1. CheckPayBankStatus: Tell the user the status of their paycheck bank integration ",
    starter_prompt: starter_prompt_generic,
    example_conversation_history: [
            "user: I'd like to check paycheck bank integration",
            "agent: Sure! I can help you out with that. May I have your email address?",
            "user: bob.johnson@emailzzz.com",
            "agent: Great! I can tell you what the status is for your paycheck bank integration.",
            "user_confirmed_tool_run: <user clicks confirm on CheckPayBankStatus tool>",
            "tool_result: { 'status': connected }",
            "agent: Your paycheck bank deposit integration is properly connected.",
        ].join('\n ')
};

export const hr_goals: AgentGoal[] = [
    goal_hr_schedule_pto,
    goal_hr_check_pto,
    goal_hr_check_paycheck_bank_integration_status,
];

export const goalList: AgentGoal[] = [
    ...hr_goals
];
