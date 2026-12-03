
import type { ServiceImageKey } from './servicesContent';
import type { Pet } from './types';

export const petImages: Record<Pet['image'], number> = {
  bella: require('../../assets/pets/bella.jpg'),
  milo: require('../../assets/pets/milo.jpg'),
  pepper: require('../../assets/pets/pepper.jpg'),
  scout: require('../../assets/pets/scout.jpg'),
  rosie: require('../../assets/pets/rosie.jpg'),
};

/** Stock photos of pets doing each activity (Pexels License; credits in assets/LICENSES.md). */
export const activityPhotos = {
  feed: require('../../assets/photos/feed.jpg'),
  water: require('../../assets/photos/water.jpg'),
  walk: require('../../assets/photos/walk.jpg'),
  pill: require('../../assets/photos/pill.jpg'),
  brushDog: require('../../assets/photos/brush-dog.jpg'),
  brushCat: require('../../assets/photos/brush-cat.jpg'),
  playDog: require('../../assets/photos/play-dog.jpg'),
  playCat: require('../../assets/photos/play-cat.jpg'),
  bath: require('../../assets/photos/bath.jpg'),
  weigh: require('../../assets/photos/weigh.jpg'),
  yard: require('../../assets/photos/yard.jpg'),
  litter: require('../../assets/photos/litter.jpg'),
  train: require('../../assets/photos/train.jpg'),
  vetCat: require('../../assets/photos/vet-cat.jpg'),
} as const satisfies Record<string, number>;

/** Service photos (resized, from the PawKeep website repo). Brand-logo photos are deliberately not used. */
export const serviceImages: Record<ServiceImageKey, number> = {
  yardBefore: require('../../assets/services/dog-yard-before.jpg'),
  yardAfter: require('../../assets/services/dog-yard-after.jpg'),
  litter: require('../../assets/photos/litter.jpg'),
  groomDog: require('../../assets/photos/bath.jpg'),
  groomCat: require('../../assets/photos/brush-cat.jpg'),
  vet: require('../../assets/photos/vet-cat.jpg'),
  trainCat: require('../../assets/services/cat-training.jpg'),
  // Training is dogs only, so its hero is an existing dog photo.
  trainDog: require('../../assets/photos/train.jpg'),
  farewell: require('../../assets/pets/pepper.jpg'),
};
