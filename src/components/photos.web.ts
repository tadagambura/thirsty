// The web build is only used for tests and previews: growth photos are a phone feature.
import type { PhotoResult } from './photos';

export const PHOTOS_SUPPORTED = false;
export const photoUri = (file: string) => file;
export const hasPhoto = (_file: string) => true;
export const getPhoto = async (_from: 'camera' | 'library'): Promise<PhotoResult> => ({ status: 'error' });
export const sharePhoto = async (_file: string) => {};
export const tidyPhotos = () => {};
