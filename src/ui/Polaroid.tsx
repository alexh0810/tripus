import { usePhotoUrl } from '../store/usePhotoUrl';

export function Polaroid({ photoId, alt, index }: { photoId: string; alt: string; index: number }) {
  const url = usePhotoUrl(photoId);
  return (
    <div className="bg-white p-[5px] pb-4 shadow-photo" style={{ transform: `rotate(${index % 2 ? 3 : -3}deg)` }}>
      {url
        ? <img src={url} alt={alt} className="block h-[86px] w-full object-cover" />
        : <div className="h-[86px] bg-cream" />}
    </div>
  );
}
