
import type { ServiceImageKey } from './servicesContent';
import type { Pet } from './types';

export const petImages: Record<Pet['image'], number> = {
  bella: require('../../assets/pets/bella.jpg'),
  milo: require('../../assets/pets/milo.jpg'),
  pepper: require('../../assets/pets/pepper.jpg'),
  scout: require('../../assets/pets/scout.jpg'),
  rosie: require('../../assets/pets/rosie.jpg'),
};

/** Service photos (resized, from the PawKeep website repo). Brand-logo photos are deliberately not used. */
export const serviceImages: Record<ServiceImageKey, number> = {
  yardBefore: require('../../assets/services/dog-yard-before.jpg'),
  yardAfter: require('../../assets/services/dog-yard-after.jpg'),
  litter: require('../../assets/services/cat-plan.jpg'),
  groomDog: require('../../assets/services/dog-grooming.jpg'),
  groomCat: require('../../assets/services/cat-grooming.jpg'),
  vet: require('../../assets/services/cat-vet.jpg'),
  trainCat: require('../../assets/services/cat-training.jpg'),
  // Training is dogs only, so its hero is an existing dog photo.
  trainDog: require('../../assets/pets/scout.jpg'),
  farewell: require('../../assets/pets/pepper.jpg'),
};
