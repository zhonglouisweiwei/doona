import {useState} from 'react';
import Translate from '../ui/icons/Translate';
import {useT, type Lang} from '../i18n';
import {ChoiceMenu} from '../ui/ui';
import {languageItems} from './view';

// Language selector shared by the top telemetry ribbon and the sign-in screen.
export function LanguageMenu({lang, pickLang}: {lang: Lang; pickLang: (lang: Lang) => void}) {
  const t = useT();
  const [first] = useState(lang);
  return (
    <ChoiceMenu quiet chevron={false} label={t('ui.lang')} value={lang} onChange={k => pickLang(k as Lang)} items={languageItems}>
      <Translate key={lang} className={lang !== first ? 'rp-icon-in' : undefined} />
    </ChoiceMenu>
  );
}
