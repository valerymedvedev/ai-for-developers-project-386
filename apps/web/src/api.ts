import {
  ApiErrorFromJSON,
  ResponseError,
  type CreateMeetingTypeRequest,
  Configuration,
  MeetingTypesApi,
  type MeetingTypesResponse,
} from "./generated";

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

export async function createMeetingType(createMeetingTypeRequest: CreateMeetingTypeRequest) {
  try {
    return {
      status: "created",
      type: await api.createMeetingType({ createMeetingTypeRequest }),
    } as const;
  } catch (error) {
    if (error instanceof ResponseError && error.response.status === 409)
      return { status: "conflict" } as const;
    if (error instanceof ResponseError && error.response.status === 400) {
      const details = await error.response
        .json()
        .then(ApiErrorFromJSON)
        .catch(() => undefined);
      if (details?.errors?.length) return { status: "invalid", errors: details.errors } as const;
    }
    return { status: "failed" } as const;
  }
}
