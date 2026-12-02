import hollyhr from "../../hollyhr.app.mjs";

export default {
  key: "hollyhr-decline-time-off",
  name: "Decline Time Off",
  description: "Decline a pending time-off request in HollyHR. The requester is told it was declined, with the optional `responseNote`."
    + " Only pending requests (`status_code` `pending`) can be declined; anything else fails without a change."
    + " Use **List Time Off** with `status` set to `pending_approval` to find requests, or map `id` from the **New Time-Off Request (Instant)** source. Use **Approve Time Off** to approve a request instead."
    + " Needs an API key with the `time_off:read` and `time_off:write` scopes."
    + " [See the documentation](https://developers.hollyhr.com/reference/time-off#decline-a-pending-time-off-request)",
  version: "0.0.1",
  type: "action",
  ai: "optimized",
  annotations: {
    destructiveHint: false,
    openWorldHint: true,
    readOnlyHint: false,
  },
  props: {
    hollyhr,
    timeOffId: {
      propDefinition: [
        hollyhr,
        "timeOffId",
      ],
    },
    responseNote: {
      type: "string",
      label: "Response Note",
      description: "A private note for the requester saying why, up to 2,000 characters, e.g. `We are short-staffed that week. Could you move it to the week after?`. It is not shared in webhooks or the API.",
      optional: true,
    },
  },
  async run({ $ }) {
    const response = await this.hollyhr.decideTimeOff({
      $,
      timeOffId: this.timeOffId,
      decision: "decline",
      data: {
        response_note: this.responseNote?.trim() || undefined,
      },
    });
    $.export("$summary", `Declined time off ${response.data.id} (${response.data.start_date} to ${response.data.end_date})`);
    return response;
  },
};
