export interface RssFeedSubscription {
  id: string;
  name: string;
  url: string;
  category: string;
  enabled: boolean;
}

export interface BriefingArticle {
  id: string;
  title: string;
  url: string;
  summary: string;
  source: string;
  publishedAt: string;
}

const RSS_SUBS_STORAGE_KEY = 'imix_rss_subscriptions_v1';

export const DEFAULT_RSS_FEEDS: RssFeedSubscription[] = [
  {
    id: 'feed-vne-latest',
    name: 'VnExpress Tin mới',
    url: 'https://vnexpress.net/rss/tin-moi-nhat.rss',
    category: 'Tổng hợp',
    enabled: true,
  },
  {
    id: 'feed-vne-tech',
    name: 'VnExpress Số hóa',
    url: 'https://vnexpress.net/rss/so-hoa.rss',
    category: 'Công nghệ',
    enabled: true,
  },
  {
    id: 'feed-vne-biz',
    name: 'VnExpress Kinh doanh',
    url: 'https://vnexpress.net/rss/kinh-doanh.rss',
    category: 'Kinh doanh',
    enabled: true,
  },
  {
    id: 'feed-tt-tech',
    name: 'Tuổi Trẻ Công nghệ',
    url: 'https://tuoitre.vn/rss/nhip-song-so.rss',
    category: 'Công nghệ',
    enabled: false,
  },
  {
    id: 'feed-cafef',
    name: 'CafeF Tài chính',
    url: 'https://cafef.vn/trang-chu.rss',
    category: 'Tài chính',
    enabled: false,
  },
];

export function loadRssSubscriptions(): RssFeedSubscription[] {
  try {
    const raw = localStorage.getItem(RSS_SUBS_STORAGE_KEY);
    if (!raw) return DEFAULT_RSS_FEEDS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_RSS_FEEDS;
    return parsed as RssFeedSubscription[];
  } catch {
    return DEFAULT_RSS_FEEDS;
  }
}

export function saveRssSubscriptions(feeds: RssFeedSubscription[]): void {
  try {
    localStorage.setItem(RSS_SUBS_STORAGE_KEY, JSON.stringify(feeds.slice(0, 30)));
  } catch {
    // ignore storage errors
  }
}
