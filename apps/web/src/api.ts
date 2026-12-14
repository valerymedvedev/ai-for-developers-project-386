import { Configuration, MeetingTypesApi, type MeetingTypesResponse } from "./generated";

const api = new MeetingTypesApi(new Configuration({ basePath: "" }));

export type CatalogResult =
  | { status: "loaded"; catalog: MeetingTypesResponse }
  | { status: "failed" };

export async function listMeetingTypes(signal: AbortSignal): Promise<CatalogResult> {
  try {
    return { status: "loaded", catalog: await api.listMeetingTypes({ signal }) };
  } catch {
    return { status: "failed" };
  }
}
