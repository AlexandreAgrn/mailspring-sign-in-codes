import { Actions, DatabaseStore, TaskFactory, Thread } from 'mailspring-exports';

const SOURCE = 'Sign-in Codes';

/** Marks the thread as read and archives it, like Mailspring's own Archive action. */
export async function archiveThread(threadId: string | null | undefined): Promise<boolean> {
  if (!threadId) return false;
  try {
    const thread = await DatabaseStore.find(Thread, threadId);
    if (!thread) return false;
    Actions.queueTasks([
      TaskFactory.taskForSettingUnread({ threads: [thread], unread: false, source: SOURCE }),
      ...TaskFactory.tasksForArchiving({ threads: [thread], source: SOURCE }),
    ]);
    return true;
  } catch (err) {
    console.error('[sign-in-codes] could not archive the thread', err);
    return false;
  }
}
