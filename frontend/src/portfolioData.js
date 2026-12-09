import alertoCalbayogImage from './assets/alertocalbayog.png';
import crmsImage from './assets/CMRS.png';
import fpopClinicImage from './assets/fpopclinic.png';

export const portfolioAssetMap = {
  'asset:alertocalbayog': alertoCalbayogImage,
  'asset:crms': crmsImage,
  'asset:fpopclinic': fpopClinicImage,
};

export function resolvePortfolioAsset(path) {
  return portfolioAssetMap[path] || path;
}
