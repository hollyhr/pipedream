import hollyhr from "../../hollyhr.app.mjs";

export default {
  key: "hollyhr-list-people",
  name: "List People",
  description: "List people in HollyHR, newest changes first, optionally filtered by a name or email search."
    + " Use it to find a person's `id` for **Create Person** (`managerId`) or **List Time Off** (`personId`), or to check whether someone already exists before **Create Person**."
    + " Results come one page at a time: pass `pagination.next_cursor` back as `cursor` while `pagination.has_more` is true."
    + " Needs an API key with the `people:read` scope."
    + " [See the documentation](https://developers.hollyhr.com/reference/people#list-people)",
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
    search: {
      type: "string",
      label: "Search",
      description: "Text to match against names and work email, e.g. `rahman`.",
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
    const response = await this.hollyhr.listPeople({
      $,
      params: {
        search: this.search,
        limit: this.limit,
        cursor: this.cursor,
        sort: "updated_at_desc",
      },
    });
    $.export("$summary", `Found ${response.data.length} ${response.data.length === 1
      ? "person"
      : "people"}${response.pagination?.has_more
      ? " (more available)"
      : ""}`);
    return response;
  },
};
