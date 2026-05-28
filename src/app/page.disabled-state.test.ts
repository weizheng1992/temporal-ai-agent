import { readFileSync } from 'node:fs';

const source = readFileSync('src/app/page.tsx', 'utf8');
const disabledByDoneCount = source.match(/disabled=\{isLoadingAction \|\| done\}/g)?.length ?? 0;

if (disabledByDoneCount > 0) {
  throw new Error(`Expected input controls not to be disabled by done, found ${disabledByDoneCount} occurrences`);
}

const disabledByLoadingCount = source.match(/disabled=\{isLoadingAction\}/g)?.length ?? 0;
if (disabledByLoadingCount < 2) {
  throw new Error(`Expected Input and Send button to be disabled by loading state only, found ${disabledByLoadingCount} occurrences`);
}
