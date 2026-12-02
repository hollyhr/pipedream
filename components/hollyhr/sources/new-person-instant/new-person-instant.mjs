import common from "../common/webhook.mjs";
import sampleEmit from "./test-event.mjs";

export default {
  ...common,
  key: "hollyhr-new-person-instant",
  name: "New Person (Instant)",
  description: "Emit new event when a person is added to HollyHR, whether in the app, by import or through the API. [See the documentation](https://developers.hollyhr.com/webhooks)",
  version: "0.0.1",
  type: "source",
  dedupe: "unique",
  methods: {
    ...common.methods,
    getEventType() {
      return "person.created";
    },
    getWebhookName() {
      return "New Person";
    },
    generateMeta(person) {
      return {
        id: person.event.id,
        summary: `New person: ${person.display_name}`,
        ts: Date.parse(person.event.occurred_at) || Date.now(),
      };
    },
  },
  sampleEmit,
};
