/** The shared core names the forbidden times in English only; Home shows them in the person's language. */
const KEY_BY_CORE_LABEL: Record<string, string> = {
  'Around Sunrise': 'sunrise',
  'Solar Zenith (Istiwa)': 'zenith',
  'Forbidden — At Sunset': 'sunset',
};

export function forbiddenName(coreLabel: string, t: (key: string) => string): string {
  const key = KEY_BY_CORE_LABEL[coreLabel];
  return key ? t(`home.forbiddenAt.${key}`) : coreLabel;
}
