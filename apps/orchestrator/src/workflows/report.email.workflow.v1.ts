import {
  continueAsNew,
  proxyActivities,
  sleep,
  workflowInfo,
} from '@temporalio/workflow';
import { ReportActivity } from '@gitroom/orchestrator/activities/report.activity';

const { sendDueReportEmails } = proxyActivities<ReportActivity>({
  startToCloseTimeout: '10 minute',
  retry: {
    maximumAttempts: 3,
    backoffCoefficient: 1,
    initialInterval: '1 minute',
  },
});

export async function reportEmailWorkflowV1() {
  let loops = 0;
  while (true) {
    await sendDueReportEmails();
    await sleep('1 hour');
    if (++loops >= 24 || workflowInfo().historyLength > 1000) {
      await continueAsNew<typeof reportEmailWorkflowV1>();
    }
  }
}
