import en from '../locales/en.json';
import fr from '../locales/fr.json';

function keys(o: object, p = ''): string[] {
  return Object.entries(o).flatMap(([k, v]) =>
    v && typeof v === 'object' ? keys(v as object, `${p}${k}.`) : [`${p}${k}`],
  );
}

it('le français et l’anglais ont exactement les mêmes textes', () => {
  expect(keys(en).sort()).toEqual(keys(fr).sort());
});
