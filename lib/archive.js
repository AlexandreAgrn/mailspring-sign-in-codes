"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.archiveThread = archiveThread;
const mailspring_exports_1 = require("mailspring-exports");
const SOURCE = 'Sign-in Codes';
/** Marks the thread as read and archives it, like Mailspring's own Archive action. */
async function archiveThread(threadId) {
    if (!threadId)
        return false;
    try {
        const thread = await mailspring_exports_1.DatabaseStore.find(mailspring_exports_1.Thread, threadId);
        if (!thread)
            return false;
        mailspring_exports_1.Actions.queueTasks([
            mailspring_exports_1.TaskFactory.taskForSettingUnread({ threads: [thread], unread: false, source: SOURCE }),
            ...mailspring_exports_1.TaskFactory.tasksForArchiving({ threads: [thread], source: SOURCE }),
        ]);
        return true;
    }
    catch (err) {
        console.error('[sign-in-codes] could not archive the thread', err);
        return false;
    }
}
