
export const metaGraphGetDebug = async (
  endpoint,
  params = {},
  stepName = "Meta Graph API"
) => {
  const baseUrl = process.env.META_GRAPH_URL;

  if (!baseUrl) {
    throw new Error("META_GRAPH_URL is missing.");
  }

  const cleanEndpoint = endpoint.replace(/^\/+/, "");
  const url = new URL(
    `${baseUrl.replace(/\/+$/, "")}/${cleanEndpoint}`
  );

  // Never log access_token or app access token.
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }

//   console.log(`\n[Meta API] ${stepName}`);
//   console.log("[Meta API] Request:", {
//     endpoint: cleanEndpoint,
//     parameterNames: Object.keys(params).filter(
//       (key) => !key.toLowerCase().includes("token")
//     ),
//   });

  let response;
  let responseData;

  try {
    response = await fetch(url.toString(), {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    });

    responseData = await response.json();
  } catch (error) {
    console.error(`[Meta API] ${stepName} network/JSON error:`, {
      name: error.name,
      message: error.message,
    });

    throw new Error(
      `${stepName} request failed: ${error.message}`
    );
  }

  const apiError = responseData?.error;

//   console.log(`[Meta API] ${stepName} response:`, {
//     httpStatus: response.status,
//     ok: response.ok,
//     responseKeys: Object.keys(responseData || {}),
//     hasData: Array.isArray(responseData?.data),
//     dataCount: Array.isArray(responseData?.data)
//       ? responseData.data.length
//       : undefined,
//     hasId: Boolean(responseData?.id),
//     hasName: Boolean(responseData?.name),
//     error: apiError
//       ? {
//           message: apiError.message,
//           type: apiError.type,
//           code: apiError.code,
//           errorSubcode: apiError.error_subcode,
//           errorUserTitle: apiError.error_user_title,
//           errorUserMessage: apiError.error_user_msg,
//           fbtraceId: apiError.fbtrace_id,
//         }
//       : null,
//   });

  if (!response.ok || apiError) {
    const error = new Error(
      apiError?.message ||
        `${stepName} failed with HTTP ${response.status}`
    );

    error.meta = {
      httpStatus: response.status,
      type: apiError?.type,
      code: apiError?.code,
      errorSubcode: apiError?.error_subcode,
      fbtraceId: apiError?.fbtrace_id,
    };

    throw error;
  }

  return responseData;
};
