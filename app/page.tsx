import Link from 'next/link';
import Image from 'next/image';

const CATALOG_URL = 'https://huggingface.co/datasets/Gravatar44/record/resolve/main/global_catalog.json';

// Strict Type Definition for the Catalog
interface CatalogItem {
  id: number;
  type: 'movie' | 'series';
  title: string;
  year: string;
  quality: string;
  date_added: number;
  hls_manifest_url?: string;
  series_metadata_url?: string;
  poster_url: string;
}

export default async function CatalogGrid() {
  const res = await fetch(CATALOG_URL, { next: { revalidate: 3600 } });
  const catalog: CatalogItem[] = await res.json();

  return (
    <main className="max-w-screen-2xl mx-auto p-4 md:p-8">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4 md:gap-6">
        {catalog.map((item) => (
          <Link 
            key={item.id} 
            href={`/watch/${item.id}`}
            className="group relative flex flex-col gap-2 transition-transform duration-200 hover:-translate-y-1"
          >
            <div className="relative aspect-[2/3] w-full overflow-hidden rounded bg-neutral-900 ring-1 ring-neutral-800 group-hover:ring-neutral-500">
              <Image 
                src={item.poster_url} 
                alt={item.title} 
                fill 
                sizes="(max-width: 768px) 50vw, (max-width: 1200px) 25vw, 15vw"
                className="object-cover"
                unoptimized
              />
              <div className="absolute top-2 right-2 bg-neutral-950/80 backdrop-blur-md px-1.5 py-0.5 rounded text-[10px] font-mono text-neutral-400 uppercase border border-neutral-800">
                {item.type}
              </div>
            </div>
            <div>
              <h2 className="text-sm font-medium leading-tight line-clamp-1 group-hover:text-white">{item.title}</h2>
              <p className="text-xs text-neutral-500 font-mono mt-0.5">{item.year} • {item.quality || '1080p'}</p>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}