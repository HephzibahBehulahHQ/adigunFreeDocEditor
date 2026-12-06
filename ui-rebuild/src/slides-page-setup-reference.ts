/** Owner presets and official WPS 2021 Page Setup reference; no geometry engine. */
export const slidePageSetupSource='https://www.wps.com/academy/how-to-set-the-slide-size-in-wps-presentation/1861473/';
export const slidePageSetupSourceImage='https://res-academy.cache.wpscdn.com/images/d4795edccffc8f612fc9b209d70815d5.gif';
export const slideSizeChoices=['Widescreen 16:9','Standard 4:3','Custom Size'] as const;
export const slideOrientations=['Portrait','Landscape'] as const;
export const slidePageSetupUnit='cm' as const;
export const slidePageSetupFields=['Slide size','Width','Height','Number slides from','Paper size','Paper width','Paper height'] as const;
export const slidePageSetupReferenceGaps=['Complete paper-size preset choices','Matching-version physical dimensions and dialog styling'];
export function slidePageSetupChoice(id:string):typeof slideSizeChoices[number]{return id.endsWith('.widescreen-16-9')?'Widescreen 16:9':id.endsWith('.standard-4-3')?'Standard 4:3':'Custom Size'}
