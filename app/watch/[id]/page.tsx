import { preload } from 'react-dom';
import Link from 'next/link';
import Image from 'next/image';

const CATALOG_URL = 'https://huggingface.co/datasets/Gravatar44/record/resolve/main/global_catalog.json';

interface CatalogItem {
  id: number;
  type: 'movie' | 'series';
  hls_manifest_url?: string;
  series_metadata_url?: string;
}

interface Episode {
  season_number: number;
  episode_number: number;
  episode_name: string;
  quality: string;
  date_added: number;
  hls_manifest_url: string;
}

interface DeepMetadata {
  id: number;
  type: 'movie' | 'series';
  title: string;
  year: string;
  rating: number;
  source: string;
  quality: string;
  duration: string;
  IMAX: boolean;
  HDR: boolean;
  poster_url: string;
  backdrop_url?: string;
  overview: string;
  date_added: number;
  available_audio?: string[];
  available_subs?: string[];
  hls_manifest_url?: string;
  episodes?: Episode[];
}

async function fetchDeepMetadata(id: string): Promise<DeepMetadata | null> {
  const catRes = await fetch(CATALOG_URL, { next: { revalidate: 3600 } });
  const catalog: CatalogItem[] = await catRes.json();
  const entry = catalog.find((i) => i.id.toString() === id);
  
  if (!entry) return null;
  
  const metaUrl = entry.type === 'movie' 
    ? entry.hls_manifest_url!.replace('master.m3u8', 'metadata.json')
    : entry.series_metadata_url!;

  const metaRes = await fetch(metaUrl, { cache: 'no-store' });
  return await metaRes.json();
}

export default async function WatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await fetchDeepMetadata(id);

  if (!data) {
    return (
      <div className="flex h-screen items-center justify-center text-neutral-500 font-mono tracking-widest">
        404 | ASSET NOT FOUND
      </div>
    );
  }

  if (data.type === 'movie' && data.hls_manifest_url) {
    preload(data.hls_manifest_url, { as: 'fetch', crossOrigin: 'anonymous' });
  }

  return (
    <main className="max-w-screen-xl mx-auto p-4 md:p-8 flex flex-col md:flex-row gap-8 items-start mt-8">
      
      {/* Poster Column - Fixed Next.js Image Warning */}
      <div className="w-full md:w-1/3 lg:w-1/4 shrink-0">
        <Image 
          src={data.poster_url} 
          alt={data.title} 
          width={600}
          height={900}
          className="w-full h-auto rounded border border-neutral-800 shadow-2xl" 
          unoptimized
          priority
        />
      </div>

      <div className="flex-1 flex flex-col gap-6">
        <div>
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-neutral-100 mb-2">{data.title}</h1>
          <div className="flex flex-wrap gap-2 text-xs font-mono">
            <span className="text-neutral-400">{data.year}</span>
            <span className="text-neutral-700">•</span>
            <span className="text-neutral-400">{data.duration}</span>
            <span className="text-neutral-700">•</span>
            <span className="text-yellow-600">★ {data.rating}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 font-mono text-[10px] uppercase tracking-wider">
          <Badge text={data.quality || '1080P'} />
          <Badge text={data.source} />
          {data.HDR && <Badge text="HDR / DV" highlight />}
          {data.IMAX && <Badge text="IMAX ENHANCED" highlight />}
          {data.available_audio && <Badge text={`${data.available_audio.length} AUDIO`} />}
          {data.available_subs && <Badge text={`${data.available_subs.length} SUBS`} />}
        </div>

        <p className="text-neutral-400 text-sm leading-relaxed max-w-3xl border-l-2 border-neutral-800 pl-4">
          {data.overview}
        </p>

        <div className="pt-6 border-t border-neutral-900">
          {data.type === 'movie' ? (
            <Link 
              href={`/watch/${data.id}/play`}
              className="inline-flex items-center justify-center bg-neutral-200 text-neutral-950 px-8 py-3 rounded font-bold tracking-widest text-sm hover:bg-white transition-colors"
            >
              ▶ PLAY MOVIE
            </Link>
          ) : (
            <EpisodeList episodes={data.episodes || []} />
          )}
        </div>
      </div>
    </main>
  );
}

function Badge({ text, highlight = false }: { text: string, highlight?: boolean }) {
  return (
    <span className={`px-2 py-1 rounded border ${highlight ? 'bg-neutral-800 border-neutral-500 text-neutral-200' : 'bg-neutral-900 border-neutral-800 text-neutral-500'}`}>
      {text}
    </span>
  );
}

function EpisodeList({ episodes }: { episodes: Episode[] }) {
  if (episodes.length === 0) return <div className="text-neutral-600 font-mono text-sm">NO EPISODES FOUND</div>;

  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-mono text-xs tracking-widest text-neutral-500 mb-2 uppercase">Episodes Directory</h3>
      {episodes.map((ep) => (
        <Link 
          key={`${ep.season_number}-${ep.episode_number}`}
          href={`/watch/series/play?manifest=${encodeURIComponent(ep.hls_manifest_url)}&title=${encodeURIComponent(ep.episode_name)}`}
          className="flex items-center justify-between p-3 bg-neutral-950 border border-neutral-900 hover:border-neutral-700 rounded transition-colors group"
        >
          <span className="text-sm font-medium text-neutral-300 group-hover:text-white">
            <span className="text-neutral-600 font-mono mr-3">S{ep.season_number.toString().padStart(2, '0')} E{ep.episode_number.toString().padStart(2, '0')}</span> 
            {ep.episode_name}
          </span>
          <span className="text-[10px] font-mono text-neutral-600 uppercase border border-neutral-800 px-1.5 py-0.5 rounded">
            {ep.quality || '1080p'}
          </span>
        </Link>
      ))}
    </div>
  );
}