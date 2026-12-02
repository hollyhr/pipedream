import common from "../common/webhook.mjs";
import sampleEmit from "./test-event.mjs";

export default {
  ...common,
  key: "hollyhr-new-time-off-request-instant",
  name: "New Time-Off Request (Instant)",
  description: "Emit new event when time off is requested or recorded in HollyHR. Requests waiting for a decision have `status_code` `pending`; pass their `id` to **Approve Time Off** or **Decline Time Off**. [See the documentation](https://developers.hollyhr.com/webhooks)",
  version: "0.0.1",
  type: "source",
  dedupe: "unique",
  methods: {
    ...common.methods,
    getEventType() {
      return "time_off.created";
    },
    getWebhookName() {
      return "New Time-Off Request";
    },
    generateMeta(timeOff) {
      return {
        id: timeOff.event.id,
        summary: `New ${timeOff.type}: ${timeOff.start_date} to ${timeOff.end_date}`,
        ts: Date.parse(timeOff.event.occurred_at) || Date.now(),
      };
    },
  },
  sampleEmit,
};
