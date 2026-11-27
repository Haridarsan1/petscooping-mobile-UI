
import type { Pet } from './types';

export const petImages: Record<Pet['image'], number> = {
  bella: require('../../assets/pets/bella.jpg'),
  milo: require('../../assets/pets/milo.jpg'),
  pepper: require('../../assets/pets/pepper.jpg'),
  scout: require('../../assets/pets/scout.jpg'),
  rosie: require('../../assets/pets/rosie.jpg'),
};
