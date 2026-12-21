import { MetadataRoute } from 'next';
import { POSTS } from './(landing)/blog/posts';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://miestadoacademico.com.ar';

  return [
    {
      url: `${baseUrl}/`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 1,
    },
    {
      url: `${baseUrl}/blog`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    ...POSTS.map((p) => ({
      url: `${baseUrl}/blog/${p.slug}`,
      lastModified: new Date(`${p.fecha}T12:00:00`),
      changeFrequency: 'yearly' as const,
      priority: 0.7,
    })),
    {
      url: `${baseUrl}/terminos`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${baseUrl}/privacidad`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    }
  ];
}