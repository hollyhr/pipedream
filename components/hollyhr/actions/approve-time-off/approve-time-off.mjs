import hollyhr from "../../hollyhr.app.mjs";

export default {
  key: "hollyhr-approve-time-off",
  name: "Approve Time Off",
  description: "Approve a pending time-off request in HollyHR. The requester is told it was approved, and approved leave comes off their balance."
    + " Only pending requests (`status_code` `pending`) can be approved; anything else fails without a change."
    + " Use **List Time Off** with `status` set to `pending_approval` to find requests, or map `id` from the **New Time-Off Request (Instant)** source. Use **Decline Time Off** to turn a request down instead."
    + " Nobody can approve their own request through a key acting for them."
    + " Needs an API key with the `time_off:read` and `time_off:write` scopes."
    + " [See the documentation](https://developers.hollyhr.com/reference/time-off#approve-a-pending-time-off-request)",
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
  },
  async run({ $ }) {
    const response = await this.hollyhr.decideTimeOff({
      $,
      timeOffId: this.timeOffId,
      decision: "approve",
      data: {},
    });
    $.export("$summary", `Approved time off ${response.data.id} (${response.data.start_date} to ${response.data.end_date})`);
    return response;
  },
};
