let jobId: string;

export const useJobId = () => {
  if (!jobId) {
    throw new Error("jobId not initialized");
  }

  return { jobId };
};

export const initJobId = (id: string) => {
  jobId = id;
};
