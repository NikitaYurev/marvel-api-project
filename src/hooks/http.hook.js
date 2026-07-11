import { useState, useCallback } from "react";

export const useHttp = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const request = useCallback(
    async (url, method = "GET", body = null, headers = {}) => {
      setLoading(true);
      setError(null);

      try {
        const requestHeaders = { ...headers };

        const options = {
          method,
        };

        /*
         * Для GET-запросов Content-Type не добавляем.
         * Он нужен только тогда, когда действительно отправляется body.
         */
        if (body !== null) {
          if (body instanceof FormData) {
            options.body = body;
          } else {
            options.body =
              typeof body === "string" ? body : JSON.stringify(body);

            if (!requestHeaders["Content-Type"]) {
              requestHeaders["Content-Type"] = "application/json";
            }
          }
        }

        if (Object.keys(requestHeaders).length > 0) {
          options.headers = requestHeaders;
        }

        const response = await fetch(url, options);

        if (!response.ok) {
          throw new Error(`Could not fetch ${url}, status: ${response.status}`);
        }

        return await response.json();
      } catch (requestError) {
        console.error("Request failed:", {
          url,
          message: requestError.message,
          error: requestError,
        });

        setError(requestError.message);
        throw requestError;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    loading,
    request,
    error,
    clearError,
  };
};
