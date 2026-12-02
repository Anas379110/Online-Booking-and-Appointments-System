import type {MetadataRoute} from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'استوديو رمال — حجوزات العافية',
    short_name: 'رمال',
    description: 'استوديو عافية وعناية بالحجز المسبق — Wellness studio booked by appointment',
    start_url: '/ar',
    display: 'standalone',
    dir: 'rtl',
    lang: 'ar',
    background_color: '#faf7f2',
    theme_color: '#0d5c4d',
    icons: [],
  };
}
