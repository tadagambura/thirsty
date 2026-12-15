// Growth photos: taken or picked, shrunk, and kept in the app's own folder on this phone.
// Re-saving the picture also drops the hidden details phones add, like where it was taken.
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { orphanFiles } from '@/domain/photoFiles';
import { kv } from '@/kit/storage';
import { onWipe, uid } from '@/kit/store';

export const PHOTOS_SUPPORTED = true;
const LONGEST_SIDE = 1280;
const folder = () => new Directory(Paths.document, 'growth');

export type PhotoResult = { status: 'ok'; file: string } | { status: 'cancelled' | 'denied' | 'error' };

export function photoUri(file: string): string {
  return new File(folder(), file).uri;
}

/** False after restoring a backup on a new phone: the garden comes back, the photos don't. */
export function hasPhoto(file: string): boolean {
  return new File(folder(), file).exists;
}

export async function getPhoto(from: 'camera' | 'library'): Promise<PhotoResult> {
  try {
    if (from === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return { status: 'denied' };
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, exif: false };
    const r = from === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    const shot = r.canceled ? undefined : r.assets[0];
    if (!shot) return { status: 'cancelled' };

    const job = ImageManipulator.manipulate(shot.uri);
    if (Math.max(shot.width, shot.height) > LONGEST_SIDE) job.resize(shot.width >= shot.height ? { width: LONGEST_SIDE } : { height: LONGEST_SIDE });
    const small = await (await job.renderAsync()).saveAsync({ compress: 0.8, format: SaveFormat.JPEG });

    const dir = folder();
    if (!dir.exists) dir.create({ intermediates: true });
    const file = `${uid('g')}.jpg`;
    const temp = new File(small.uri);
    await temp.copy(new File(dir, file));
    temp.delete();
    return { status: 'ok', file };
  } catch {
    return { status: 'error' };
  }
}

export async function sharePhoto(file: string): Promise<void> {
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(photoUri(file), { mimeType: 'image/jpeg' });
}

/** Once per launch: removes files whose plant or photo is gone (after any Undo has passed). */
export function tidyPhotos(): void {
  try {
    const dir = folder();
    if (!dir.exists) return;
    const files = dir.list().filter((f): f is File => f instanceof File);
    const gone = new Set(orphanFiles(files.map((f) => f.name), kv.get('thirsty.garden')));
    files.filter((f) => gone.has(f.name)).forEach((f) => f.delete());
  } catch {
    // Only housekeeping: try again next launch.
  }
}

onWipe(() => {
  const dir = folder();
  if (dir.exists) dir.delete();
});
