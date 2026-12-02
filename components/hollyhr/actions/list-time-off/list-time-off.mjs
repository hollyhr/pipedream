import hollyhr from "../../hollyhr.app.mjs";

export default {
  key: "hollyhr-list-time-off",
  name: "List Time Off",
  description: "List time-off records in HollyHR, newest changes first, optionally for one person, one status or a date range."
    + " Use it to find pending requests for **Approve Time Off** or **Decline Time Off** (set `status` to `pending_approval`)."
    + " Results come one page at a time: pass `pagination.next_cursor` back as `cursor` while `pagination.has_more` is true."
    + " Needs an API key with the `time_off:read` scope."
    + " [See the documentation](https://developers.hollyhr.com/reference/time-off#list-time-off-records)",
  version: "0.0.1",
  type: "action",
  ai: "optimized",
  annotations: {
    destructiveHint: false,
    openWorldHint: true,
    readOnlyHint: true,
  },
  props: {
    hollyhr,
    status: {
      type: "string",
      label: "Status",
      description: "Only return records with this status. One of `pending_approval`, `approved`, `declined`, e.g. `pending_approval`.",
      options: [
        "pending_approval",
        "approved",
        "declined",
      ],
      optional: true,
    },
    personId: {
      propDefinition: [
        hollyhr,
        "personId",
      ],
      description: "Only return time off for this person, e.g. `per_8k2m4n6p9q3r`. Use **List People** to find it (the `id` field).",
      optional: true,
    },
    from: {
      type: "string",
      label: "From",
      description: "Only return time off that ends on or after this date, as `YYYY-MM-DD`, e.g. `2026-08-01`.",
      optional: true,
    },
    to: {
      type: "string",
      label: "To",
      description: "Only return time off that starts on or before this date, as `YYYY-MM-DD`, e.g. `2026-08-31`.",
      optional: true,
    },
    limit: {
      propDefinition: [
        hollyhr,
        "limit",
      ],
    },
    cursor: {
      propDefinition: [
        hollyhr,
        "cursor",
      ],
    },
  },
  async run({ $ }) {
    const response = await this.hollyhr.listTimeOff({
      $,
      params: {
        status: this.status,
        person_id: this.personId,
        from: this.from,
        to: this.to,
        limit: this.limit,
        cursor: this.cursor,
        sort: "updated_at_desc",
      },
    });
    $.export("$summary", `Found ${response.data.length} time-off record${response.data.length === 1
      ? ""
      : "s"}${response.pagination?.has_more
      ? " (more available)"
      : ""}`);
    return response;
  },
};
