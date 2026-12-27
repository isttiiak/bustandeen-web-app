/** How long the Arabic of a surah waits for the lines around it. */
const SOON_MS = 1500;

/** What `promise` gives, or `meanwhile` when it takes longer than `SOON_MS`. */
export async function soonOr<T, M>(promise: Promise<T>, meanwhile: M): Promise<T | M> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<M>((resolve) => {
    timer = setTimeout(() => resolve(meanwhile), SOON_MS);
  });
  try {
    return await Promise.race([promise, late]);
  } finally {
    clearTimeout(timer);
  }
}
