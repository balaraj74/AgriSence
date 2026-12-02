import { useCallback } from 'react';
import { resolveTypeStyle, type TypeVariant } from '../../theme/tokens';
import { useI18n } from '../../i18n';

/**
 * Returns a helper resolving locale-aware Field Journal typography styles.
 */
export function useJournalTextStyle() {
  const { locale } = useI18n();
  return useCallback(
    (variant: TypeVariant) => resolveTypeStyle(variant, locale),
    [locale]
  );
}
