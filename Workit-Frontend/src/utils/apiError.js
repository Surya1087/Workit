export const getApiErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  const responseError = error?.response?.data?.error;
  if (typeof responseError === 'string' && responseError.trim()) return responseError;
  if (typeof responseError?.message === 'string' && responseError.message.trim()) return responseError.message;
  if (typeof error?.response?.data?.message === 'string' && error.response.data.message.trim()) {
    return error.response.data.message;
  }
  if (typeof error?.message === 'string' && error.message.trim()) return error.message;
  return fallback;
};
