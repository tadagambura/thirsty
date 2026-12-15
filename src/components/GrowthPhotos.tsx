import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView } from 'react-native';
import { FREE_PHOTOS, photoDue, photoTimeline, type Photo, type Plant } from '@/domain/plants';
import { formatDay, todayKey } from '@/kit/dates';
import { useFeedback } from '@/kit/feedback';
import { useGated } from '@/kit/gate';
import { useTheme } from '@/kit/theme';
import { Button, Card, Muted, Row, Section, Sheet, Stack, Strong } from '@/kit/ui';
import { useGarden } from '@/state/garden';
import { getPhoto, hasPhoto, PHOTOS_SUPPORTED, photoUri, sharePhoto } from './photos';

const FRAME_MS = 700;

function Timelapse({ photos, name }: { photos: Photo[]; name: string }) {
  const { radius, c } = useTheme();
  const [i, setI] = useState(0);
  const done = i >= photos.length - 1;
  useEffect(() => {
    if (done) return;
    const t = setTimeout(() => setI((n) => n + 1), FRAME_MS);
    return () => clearTimeout(t);
  }, [i, done]);
  const now = photos[Math.min(i, photos.length - 1)];
  return (
    <Stack>
      {/* Every frame stays mounted, so there's no flash while the next one loads. */}
      <Stack gap={0} style={{ aspectRatio: 3 / 4, maxHeight: 440, borderRadius: radius, overflow: 'hidden', backgroundColor: c.surfaceAlt }}>
        {photos.map((p) => (
          <Image key={p.id} source={{ uri: photoUri(p.file) }} resizeMode="cover" fadeDuration={0} style={{ position: 'absolute', width: '100%', height: '100%', opacity: p.id === now.id ? 1 : 0 }} />
        ))}
      </Stack>
      <Strong testID="timelapse-day">{`${name}, ${formatDay(now.day)}`}</Strong>
      <Button title="Play again" variant="secondary" disabled={!done} onPress={() => setI(0)} testID="timelapse-again" />
    </Stack>
  );
}

export function GrowthPhotos({ plant }: { plant: Plant }) {
  const { radius, c } = useTheme();
  const { toast, confirm } = useFeedback();
  const premium = useGated('premium', `Free keeps ${FREE_PHOTOS} growth photos per plant. Premium keeps as many as you like and plays them as a time-lapse.`);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<Photo | null>(null);
  const [playing, setPlaying] = useState(false);
  if (!PHOTOS_SUPPORTED) return null;

  const photos = photoTimeline(plant).filter((p) => hasPhoto(p.file));
  const start = () => (photos.length < FREE_PHOTOS ? setAdding(true) : premium.run(() => setAdding(true)));

  const add = async (from: 'camera' | 'library') => {
    setBusy(true);
    const r = await getPhoto(from);
    setBusy(false);
    if (r.status === 'cancelled') return;
    setAdding(false);
    if (r.status !== 'ok') {
      toast(r.status === 'denied' ? 'Thirsty needs the camera for that. You can allow it in your phone settings, or choose a photo instead.' : "That photo didn't save. Please try again.");
      return;
    }
    const { gems } = useGarden.getState().addPhoto(plant.id, r.file);
    toast(gems ? `Photo saved. +${gems} gems` : 'Photo saved.');
  };

  const remove = async (photo: Photo) => {
    setOpen(null);
    if (!(await confirm({ title: 'Delete this photo?', confirmLabel: 'Delete', destructive: true }))) return;
    useGarden.getState().removePhoto(plant.id, photo.id);
    toast('Photo deleted.');
  };

  return (
    <Section title="Growth photos">
      {photos.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }} testID="growth-photos">
          {photos.map((p) => (
            <Pressable key={p.id} onPress={() => setOpen(p)} accessibilityRole="button" accessibilityLabel={`Photo from ${formatDay(p.day)}`}>
              <Image source={{ uri: photoUri(p.file) }} style={{ width: 108, height: 144, borderRadius: radius, backgroundColor: c.surfaceAlt }} />
              <Muted>{formatDay(p.day)}</Muted>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
      {photoDue({ ...plant, photos }, todayKey()) ? (
        <Card tone="alt" testID="photo-due">
          <Strong>{photos.length ? `Time for ${plant.nickname}'s monthly photo` : `Take ${plant.nickname}'s first photo`}</Strong>
          <Muted>One a month, from the same spot, shows how much has grown. Photos are kept on your phone and we never get a copy.</Muted>
        </Card>
      ) : null}
      <Row wrap gap={8}>
        <Button small title="Add a photo" icon="camera-outline" onPress={start} testID="add-photo" />
        {photos.length > 1 ? <Button small variant="secondary" title="Play time-lapse" icon="play-outline" onPress={() => premium.run(() => setPlaying(true))} testID="timelapse" /> : null}
      </Row>

      <Sheet visible={adding} onClose={() => setAdding(false)} title={`A photo of ${plant.nickname}`}>
        <Stack>
          <Button title="Take a photo" icon="camera-outline" disabled={busy} onPress={() => add('camera')} testID="photo-camera" />
          <Button title="Choose from my photos" icon="images-outline" variant="secondary" disabled={busy} onPress={() => add('library')} testID="photo-library" />
        </Stack>
      </Sheet>
      <Sheet visible={!!open} onClose={() => setOpen(null)} title={open ? formatDay(open.day) : ''}>
        {open ? (
          <Stack>
            <Image source={{ uri: photoUri(open.file) }} resizeMode="contain" accessibilityLabel={`${plant.nickname} on ${formatDay(open.day)}`} style={{ width: '100%', height: 420, borderRadius: radius }} />
            <Row gap={8}>
              <Button small variant="secondary" title="Share" icon="share-outline" onPress={() => sharePhoto(open.file).catch(() => toast("Couldn't share that photo."))} />
              <Button small variant="ghost" title="Delete" icon="trash-outline" onPress={() => remove(open)} testID="photo-delete" />
            </Row>
          </Stack>
        ) : null}
      </Sheet>
      <Sheet visible={playing} onClose={() => setPlaying(false)} title="Time-lapse">
        {playing ? <Timelapse photos={photos} name={plant.nickname} /> : null}
      </Sheet>
      {premium.sheet}
    </Section>
  );
}
