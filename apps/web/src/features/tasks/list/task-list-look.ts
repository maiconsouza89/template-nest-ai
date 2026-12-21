// The classes the parts of the list of the tasks share.

import { STRETCHED_LINK } from '@/components/navigation/stretched-link';

/** The link of a task, in the table and in the list: the whole row or item opens it. */
export const TASK_LINK = `font-medium ${STRETCHED_LINK}`;

/** What has a tooltip in a row, above its link, for the pointer to reach it. */
export const ABOVE_TASK_LINK = 'relative z-10';

/** A control of the list: 44px tall on the phone, 36px on the computer. */
export const CONTROL_HEIGHT = 'h-11 md:h-9';
