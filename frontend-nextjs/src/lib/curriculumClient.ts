import { getCachedChapterJson, setCachedChapterJson } from './indexedDbCache';

export interface CurriculumIdentity {
  grade: string;
  subject: string;
  book: string;
  part: string;
  unit: string;
  chapter_id: string;
  content_type: string;
}

export interface ChapterContentResponse {
  identity: CurriculumIdentity;
  contentType: string;
  data: any;
  status: string;
}

export class CurriculumApiError extends Error {
  status: number;
  code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = 'CurriculumApiError';
    this.status = status;
    this.code = code;
  }
}

export function buildCurriculumUrl(identity: {
  grade: string | number;
  subject: string;
  book?: string;
  part?: string;
  unit?: string;
  chapter_id?: string;
  content_type?: string;
}): string {
  const params = new URLSearchParams();
  if (identity.grade !== undefined && identity.grade !== null) params.set('grade', String(identity.grade).trim());
  if (identity.subject) params.set('subject', String(identity.subject).trim().toLowerCase());
  if (identity.book) params.set('book', String(identity.book).trim());
  if (identity.part) params.set('part', String(identity.part).trim());
  if (identity.unit) params.set('unit', String(identity.unit).trim());
  if (identity.chapter_id) params.set('chapter_id', String(identity.chapter_id).trim());
  if (identity.content_type) params.set('content_type', String(identity.content_type).trim());
  return `/curriculum?${params.toString()}`;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || (process.env.NODE_ENV === 'development' ? 'http://127.0.0.1:8001' : 'http://127.0.0.1:8001');

let cachedHierarchyInMemory: any[] | null = null;

export function resolveProcessedContentStaticUrl(identity: CurriculumIdentity): string {
  const urls = getProcessedContentCandidateUrls(identity);
  return urls[0] || '';
}

export function getProcessedContentCandidateUrls(identity: CurriculumIdentity): string[] {
  const g = String(identity.grade || '5').trim();
  const subj = String(identity.subject || '').toLowerCase().trim();
  const book = String(identity.book || '').toLowerCase().trim();
  const chId = String(identity.chapter_id || '').trim();
  const ct = String(identity.content_type || 'overview').toLowerCase().trim();

  const candidates: string[] = [];

  if (subj.includes('hin')) {
    candidates.push(`/ProcessedContent/Class${g}/Hindi/${chId}/${ct}.json`);
  } else if (subj.includes('mat') || subj.includes('math')) {
    if (book.includes('ii') || book.includes('part2') || book.includes('part_2')) {
      candidates.push(`/ProcessedContent/Class${g}/Maths II/${chId}/${ct}.json`);
      candidates.push(`/ProcessedContent/Class${g}/MathsII/${chId}/${ct}.json`);
      candidates.push(`/ProcessedContent/Class${g}/Maths/${chId}/${ct}.json`);
    } else {
      candidates.push(`/ProcessedContent/Class${g}/Maths I/${chId}/${ct}.json`);
      candidates.push(`/ProcessedContent/Class${g}/MathsI/${chId}/${ct}.json`);
      candidates.push(`/ProcessedContent/Class${g}/Maths/${chId}/${ct}.json`);
    }
  } else if (subj.includes('sci') || subj.includes('evs')) {
    candidates.push(`/ProcessedContent/Class${g}/Science/${chId}/${ct}.json`);
  } else if (subj.includes('soc') || subj.includes('social')) {
    if (book.includes('ii') || book.includes('part2') || book.includes('civics')) {
      candidates.push(`/ProcessedContent/Class${g}/Social II/${chId}/${ct}.json`);
      candidates.push(`/ProcessedContent/Class${g}/SocialII/${chId}/${ct}.json`);
      candidates.push(`/ProcessedContent/Class${g}/Social/${chId}/${ct}.json`);
    } else if (book.includes('iii') || book.includes('part3') || book.includes('history')) {
      candidates.push(`/ProcessedContent/Class${g}/Social III/${chId}/${ct}.json`);
      candidates.push(`/ProcessedContent/Class${g}/SocialIII/${chId}/${ct}.json`);
      candidates.push(`/ProcessedContent/Class${g}/Social/${chId}/${ct}.json`);
    } else {
      candidates.push(`/ProcessedContent/Class${g}/Social I/${chId}/${ct}.json`);
      candidates.push(`/ProcessedContent/Class${g}/SocialI/${chId}/${ct}.json`);
      candidates.push(`/ProcessedContent/Class${g}/Social/${chId}/${ct}.json`);
    }
  } else {
    candidates.push(`/ProcessedContent/Class${g}/English/${chId}/${ct}.json`);
  }

  return candidates;
}

const contentCacheMap = new Map<string, ChapterContentResponse>();

export class CurriculumApiClient {
  static async fetchHierarchy(retries = 2, delayMs = 300): Promise<any[]> {
    if (cachedHierarchyInMemory && cachedHierarchyInMemory.length > 0) {
      return cachedHierarchyInMemory;
    }

    if (typeof window !== 'undefined') {
      try {
        const cached = sessionStorage.getItem('gurukul_cached_hierarchy');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            cachedHierarchyInMemory = parsed;
            return parsed;
          }
        }
      } catch {}
    }

    const isCloudHost = typeof window !== 'undefined' && !window.location.hostname.includes('localhost') && !window.location.hostname.includes('127.0.0.1');
    const effectiveRetries = (isCloudHost && API_BASE.includes('127.0.0.1')) ? 1 : retries;

    for (let attempt = 1; attempt <= effectiveRetries; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2000);
        const res = await fetch(`${API_BASE}/api/v1/curriculum/hierarchy`, { signal: controller.signal });
        clearTimeout(timeoutId);
        if (!res.ok) {
          throw new CurriculumApiError(res.status, `Authoritative hierarchy fetch failed with HTTP ${res.status}`);
        }
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          cachedHierarchyInMemory = data;
          if (typeof window !== 'undefined') {
            try { sessionStorage.setItem('gurukul_cached_hierarchy', JSON.stringify(data)); } catch {}
          }
          return data;
        }
      } catch (err) {
        if (attempt === effectiveRetries) {
          const fallback = getFallbackHierarchy();
          cachedHierarchyInMemory = fallback;
          return fallback;
        }
        await new Promise(resolve => setTimeout(resolve, delayMs));
      }
    }
    const fallback = getFallbackHierarchy();
    cachedHierarchyInMemory = fallback;
    return fallback;
  }

  static async fetchContent(identity: CurriculumIdentity): Promise<ChapterContentResponse> {
    const cacheKey = `${identity.grade}:${identity.subject}:${identity.book}:${identity.part}:${identity.unit}:${identity.chapter_id}:${identity.content_type}`;
    if (contentCacheMap.has(cacheKey)) {
      return contentCacheMap.get(cacheKey)!;
    }

    const idbCached = await getCachedChapterJson<ChapterContentResponse>(cacheKey);
    if (idbCached) {
      contentCacheMap.set(cacheKey, idbCached);
      return idbCached;
    }

    const isCloudHost = typeof window !== 'undefined' && !window.location.hostname.includes('localhost') && !window.location.hostname.includes('127.0.0.1');

    // 1. Try Static ProcessedContent Asset Candidates IN PARALLEL for ~20ms ultra-fast load speed
    if (typeof window !== 'undefined') {
      const candidates = getProcessedContentCandidateUrls(identity);
      try {
        const parallelFetches = candidates.map(async (staticUrl) => {
          const res = await fetch(staticUrl);
          if (res.ok) {
            const data = await res.json();
            if (data) return data;
          }
          throw new Error('Static candidate invalid');
        });
        const staticData = await Promise.any(parallelFetches);
        if (staticData) {
          const response: ChapterContentResponse = {
            identity,
            contentType: identity.content_type || 'overview',
            status: 'PASS',
            data: staticData
          };
          contentCacheMap.set(cacheKey, response);
          setCachedChapterJson(cacheKey, response);
          return response;
        }
      } catch {}
    }

    // 2. Try Authoritative Backend API (Local / Custom Configured API)
    const params = new URLSearchParams({
      grade: String(identity.grade || ''),
      subject: String(identity.subject || ''),
      book: String(identity.book || ''),
      part: String(identity.part || ''),
      unit: String(identity.unit || ''),
      chapter_id: String(identity.chapter_id || ''),
      content_type: String(identity.content_type || '')
    });

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1500);
      const res = await fetch(`${API_BASE}/api/v1/curriculum/resolve?${params.toString()}`, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        if (data && data.data) {
          contentCacheMap.set(cacheKey, data);
          return data;
        }
      }
    } catch {}

    // 3. Try Static Asset as secondary fallback if local API failed
    if (typeof window !== 'undefined') {
      try {
        const staticUrl = resolveProcessedContentStaticUrl(identity);
        const staticRes = await fetch(staticUrl);
        if (staticRes.ok) {
          const staticData = await staticRes.json();
          if (staticData) {
            const response: ChapterContentResponse = {
              identity,
              contentType: identity.content_type || 'overview',
              status: 'PASS',
              data: staticData
            };
            contentCacheMap.set(cacheKey, response);
            return response;
          }
        }
      } catch {}
    }

    // 4. Fallback Client Generator
    const fallbackRes = getFallbackContentForIdentity(identity);
    contentCacheMap.set(cacheKey, fallbackRes);
    return fallbackRes;
  }
}

export function getFallbackContentForIdentity(identity: CurriculumIdentity): ChapterContentResponse {
  const ct = (identity.content_type || 'overview').toLowerCase();
  const subjName = (identity.subject || 'Subject').charAt(0).toUpperCase() + (identity.subject || 'Subject').slice(1);
  const chId = identity.chapter_id || 'C01';
  const realTitle = NCERT_CHAPTER_TITLES[chId] || `${subjName} Lesson ${chId}`;

  return {
    identity,
    contentType: ct,
    status: 'NOT_FOUND',
    data: {
      chapter_id: chId,
      chapter_title: realTitle,
      message: `No content file available for Class ${identity.grade} ${subjName} (${realTitle}) under artifact ${ct}.`
    }
  };
}

const NCERT_CHAPTER_TITLES: Record<string, string> = {
  "G10-ENG-U01-C01": "A Letter to God (including 'Dust of Snow' & 'Fire and Ice')",
  "G10-ENG-U01-C02": "Nelson Mandela: Long Walk to Freedom (including 'A Tiger in the Zoo')",
  "G10-ENG-U01-C03": "Two Stories about Flying (Part I: His First Flight & Part II: Black Aeroplane, with 'How to Tell Wild Animals' & 'The Ball Poem')",
  "G10-ENG-U01-C04": "From the Diary of Anne Frank (including 'Amanda!')",
  "G10-ENG-U01-C05": "Glimpses of India (I. A Baker from Goa, II. Coorg, III. Tea from Assam, with 'The Trees')",
  "G10-ENG-U01-C06": "Mijbil the Otter (including 'Fog')",
  "G10-ENG-U01-C07": "Madam Rides the Bus (including 'The Tale of Custard the Dragon')",
  "G10-ENG-U01-C08": "The Sermon at Benares (including 'For Anne Gregory')",
  "G10-ENG-U01-C09": "The Proposal",
  "G10-ENG-U02-C01": "A Letter to God (including 'Dust of Snow' & 'Fire and Ice')",
  "G10-ENG-U02-C02": "Nelson Mandela: Long Walk to Freedom (including 'A Tiger in the Zoo')",
  "G10-ENG-U02-C03": "Two Stories about Flying (Part I: His First Flight & Part II: Black Aeroplane, with 'How to Tell Wild Animals' & 'The Ball Poem')",
  "G10-ENG-U02-C04": "From the Diary of Anne Frank (including 'Amanda!')",
  "G10-ENG-U02-C05": "Glimpses of India (I. A Baker from Goa, II. Coorg, III. Tea from Assam, with 'The Trees')",
  "G10-ENG-U02-C06": "Mijbil the Otter (including 'Fog')",
  "G10-ENG-U02-C07": "Madam Rides the Bus (including 'The Tale of Custard the Dragon')",
  "G10-ENG-U02-C08": "The Sermon at Benares (including 'For Anne Gregory')",
  "G10-ENG-U02-C09": "The Proposal",
  "G10-ENG-U03-C01": "A Letter to God (including 'Dust of Snow' & 'Fire and Ice')",
  "G10-ENG-U03-C02": "Nelson Mandela: Long Walk to Freedom (including 'A Tiger in the Zoo')",
  "G10-ENG-U03-C03": "Two Stories about Flying (Part I: His First Flight & Part II: Black Aeroplane, with 'How to Tell Wild Animals' & 'The Ball Poem')",
  "G10-ENG-U03-C04": "From the Diary of Anne Frank (including 'Amanda!')",
  "G10-ENG-U03-C05": "Glimpses of India (I. A Baker from Goa, II. Coorg, III. Tea from Assam, with 'The Trees')",
  "G10-ENG-U03-C06": "Mijbil the Otter (including 'Fog')",
  "G10-ENG-U03-C07": "Madam Rides the Bus (including 'The Tale of Custard the Dragon')",
  "G10-ENG-U03-C08": "The Sermon at Benares (including 'For Anne Gregory')",
  "G10-ENG-U03-C09": "The Proposal",
  "G10-ENG-U04-C01": "A Letter to God (including 'Dust of Snow' & 'Fire and Ice')",
  "G10-ENG-U04-C02": "Nelson Mandela: Long Walk to Freedom (including 'A Tiger in the Zoo')",
  "G10-ENG-U04-C03": "Two Stories about Flying (Part I: His First Flight & Part II: Black Aeroplane, with 'How to Tell Wild Animals' & 'The Ball Poem')",
  "G10-ENG-U04-C04": "From the Diary of Anne Frank (including 'Amanda!')",
  "G10-ENG-U04-C05": "Glimpses of India (I. A Baker from Goa, II. Coorg, III. Tea from Assam, with 'The Trees')",
  "G10-ENG-U04-C06": "Mijbil the Otter (including 'Fog')",
  "G10-ENG-U04-C07": "Madam Rides the Bus (including 'The Tale of Custard the Dragon')",
  "G10-ENG-U04-C08": "The Sermon at Benares (including 'For Anne Gregory')",
  "G10-ENG-U04-C09": "The Proposal",
  "G10-ENG-U05-C01": "A Letter to God (including 'Dust of Snow' & 'Fire and Ice')",
  "G10-ENG-U05-C02": "Nelson Mandela: Long Walk to Freedom (including 'A Tiger in the Zoo')",
  "G10-ENG-U05-C03": "Two Stories about Flying (Part I: His First Flight & Part II: Black Aeroplane, with 'How to Tell Wild Animals' & 'The Ball Poem')",
  "G10-ENG-U05-C04": "From the Diary of Anne Frank (including 'Amanda!')",
  "G10-ENG-U05-C05": "Glimpses of India (I. A Baker from Goa, II. Coorg, III. Tea from Assam, with 'The Trees')",
  "G10-ENG-U05-C06": "Mijbil the Otter (including 'Fog')",
  "G10-ENG-U05-C07": "Madam Rides the Bus (including 'The Tale of Custard the Dragon')",
  "G10-ENG-U05-C08": "The Sermon at Benares (including 'For Anne Gregory')",
  "G10-ENG-U05-C09": "The Proposal",
  "G10-HIN-U01-C01": "पद (सूरदास) - भ्रमरगीत अंश",
  "G10-HIN-U01-C02": "राम-लक्ष्मण-परशुराम संवाद (गोस्वामी तुलसीदास)",
  "G10-HIN-U01-C03": "आत्मकथ्य (जयशंकर प्रसाद)",
  "G10-HIN-U01-C04": "उत्साह एवं अट नहीं रही है (सूर्यकांत त्रिपाठी 'निराला')",
  "G10-HIN-U01-C05": "यह दंतुरित मुसकान और फसल (नागार्जुन)",
  "G10-HIN-U01-C06": "संगतकार (मंगलेश डबराल)",
  "G10-HIN-U01-C07": "नेताजी का चश्मा (स्वयं प्रकाश)",
  "G10-HIN-U01-C08": "बालगोबिन भगत (रामवृक्ष बेनपुरी)",
  "G10-HIN-U01-C09": "लखनवी अंदाज़ (यशपाल)",
  "G10-HIN-U01-C10": "एक कहानी यह भी (मन्नू भंडारी)",
  "G10-HIN-U01-C11": "नौबतखाने में इबादत (यतीन्द्र मिश्र)",
  "G10-HIN-U01-C12": "संस्कृति (भदंत आनंद कौसल्यायन)",
  "G10-HIN-U02-C01": "पद (सूरदास) - भ्रमरगीत अंश",
  "G10-HIN-U02-C02": "राम-लक्ष्मण-परशुराम संवाद (गोस्वामी तुलसीदास)",
  "G10-HIN-U02-C03": "आत्मकथ्य (जयशंकर प्रसाद)",
  "G10-HIN-U02-C04": "उत्साह एवं अट नहीं रही है (सूर्यकांत त्रिपाठी 'निराला')",
  "G10-HIN-U02-C05": "यह दंतुरित मुसकान और फसल (नागार्जुन)",
  "G10-HIN-U02-C06": "संगतकार (मंगलेश डबराल)",
  "G10-HIN-U02-C07": "नेताजी का चश्मा (स्वयं प्रकाश)",
  "G10-HIN-U02-C08": "बालगोबिन भगत (रामवृक्ष बेनपुरी)",
  "G10-HIN-U02-C09": "लखनवी अंदाज़ (यशपाल)",
  "G10-HIN-U02-C10": "एक कहानी यह भी (मन्नू भंडारी)",
  "G10-HIN-U02-C11": "नौबतखाने में इबादत (यतीन्द्र मिश्र)",
  "G10-HIN-U02-C12": "संस्कृति (भदंत आनंद कौसल्यायन)",
  "G10-HIN-U03-C01": "पद (सूरदास) - भ्रमरगीत अंश",
  "G10-HIN-U03-C02": "राम-लक्ष्मण-परशुराम संवाद (गोस्वामी तुलसीदास)",
  "G10-HIN-U03-C03": "आत्मकथ्य (जयशंकर प्रसाद)",
  "G10-HIN-U03-C04": "उत्साह एवं अट नहीं रही है (सूर्यकांत त्रिपाठी 'निराला')",
  "G10-HIN-U03-C05": "यह दंतुरित मुसकान और फसल (नागार्जुन)",
  "G10-HIN-U03-C06": "संगतकार (मंगलेश डबराल)",
  "G10-HIN-U03-C07": "नेताजी का चश्मा (स्वयं प्रकाश)",
  "G10-HIN-U03-C08": "बालगोबिन भगत (रामवृक्ष बेनपुरी)",
  "G10-HIN-U03-C09": "लखनवी अंदाज़ (यशपाल)",
  "G10-HIN-U03-C10": "एक कहानी यह भी (मन्नू भंडारी)",
  "G10-HIN-U03-C11": "नौबतखाने में इबादत (यतीन्द्र मिश्र)",
  "G10-HIN-U03-C12": "संस्कृति (भदंत आनंद कौसल्यायन)",
  "G10-HIN-U04-C01": "पद (सूरदास) - भ्रमरगीत अंश",
  "G10-HIN-U04-C02": "राम-लक्ष्मण-परशुराम संवाद (गोस्वामी तुलसीदास)",
  "G10-HIN-U04-C03": "आत्मकथ्य (जयशंकर प्रसाद)",
  "G10-HIN-U04-C04": "उत्साह एवं अट नहीं रही है (सूर्यकांत त्रिपाठी 'निराला')",
  "G10-HIN-U04-C05": "यह दंतुरित मुसकान और फसल (नागार्जुन)",
  "G10-HIN-U04-C06": "संगतकार (मंगलेश डबराल)",
  "G10-HIN-U04-C07": "नेताजी का चश्मा (स्वयं प्रकाश)",
  "G10-HIN-U04-C08": "बालगोबिन भगत (रामवृक्ष बेनपुरी)",
  "G10-HIN-U04-C09": "लखनवी अंदाज़ (यशपाल)",
  "G10-HIN-U04-C10": "एक कहानी यह भी (मन्नू भंडारी)",
  "G10-HIN-U04-C11": "नौबतखाने में इबादत (यतीन्द्र मिश्र)",
  "G10-HIN-U04-C12": "संस्कृति (भदंत आनंद कौसल्यायन)",
  "G10-HIN-U05-C01": "पद (सूरदास) - भ्रमरगीत अंश",
  "G10-HIN-U05-C02": "राम-लक्ष्मण-परशुराम संवाद (गोस्वामी तुलसीदास)",
  "G10-HIN-U05-C03": "आत्मकथ्य (जयशंकर प्रसाद)",
  "G10-HIN-U05-C04": "उत्साह एवं अट नहीं रही है (सूर्यकांत त्रिपाठी 'निराला')",
  "G10-HIN-U05-C05": "यह दंतुरित मुसकान और फसल (नागार्जुन)",
  "G10-HIN-U05-C06": "संगतकार (मंगलेश डबराल)",
  "G10-HIN-U05-C07": "नेताजी का चश्मा (स्वयं प्रकाश)",
  "G10-HIN-U05-C08": "बालगोबिन भगत (रामवृक्ष बेनपुरी)",
  "G10-HIN-U05-C09": "लखनवी अंदाज़ (यशपाल)",
  "G10-HIN-U05-C10": "एक कहानी यह भी (मन्नू भंडारी)",
  "G10-HIN-U05-C11": "नौबतखाने में इबादत (यतीन्द्र मिश्र)",
  "G10-HIN-U05-C12": "संस्कृति (भदंत आनंद कौसल्यायन)",
  "G10-MAT-U01-C01": "Real Numbers",
  "G10-MAT-U01-C02": "Polynomials",
  "G10-MAT-U01-C03": "Pair of Linear Equations in Two Variables",
  "G10-MAT-U01-C04": "Quadratic Equations",
  "G10-MAT-U01-C05": "Arithmetic Progressions",
  "G10-MAT-U01-C06": "Triangles",
  "G10-MAT-U01-C07": "Coordinate Geometry",
  "G10-MAT-U01-C08": "Introduction to Trigonometry",
  "G10-MAT-U01-C09": "Some Applications of Trigonometry",
  "G10-MAT-U01-C10": "Circles",
  "G10-MAT-U01-C11": "Areas Related to Circles",
  "G10-MAT-U01-C12": "Surface Areas and Volumes",
  "G10-MAT-U01-C13": "Statistics",
  "G10-MAT-U01-C14": "Probability",
  "G10-MAT-U01-C15": "Appendix 1: Proofs in Mathematics",
  "G10-MAT-U01-C16": "Appendix 2: Mathematical Modelling",
  "G10-MAT-U02-C01": "Real Numbers",
  "G10-MAT-U02-C02": "Polynomials",
  "G10-MAT-U02-C03": "Pair of Linear Equations in Two Variables",
  "G10-MAT-U02-C04": "Quadratic Equations",
  "G10-MAT-U02-C05": "Arithmetic Progressions",
  "G10-MAT-U02-C06": "Triangles",
  "G10-MAT-U02-C07": "Coordinate Geometry",
  "G10-MAT-U02-C08": "Introduction to Trigonometry",
  "G10-MAT-U02-C09": "Some Applications of Trigonometry",
  "G10-MAT-U02-C10": "Circles",
  "G10-MAT-U02-C11": "Areas Related to Circles",
  "G10-MAT-U02-C12": "Surface Areas and Volumes",
  "G10-MAT-U02-C13": "Statistics",
  "G10-MAT-U02-C14": "Probability",
  "G10-MAT-U02-C15": "Appendix 1: Proofs in Mathematics",
  "G10-MAT-U02-C16": "Appendix 2: Mathematical Modelling",
  "G10-MAT-U03-C01": "Real Numbers",
  "G10-MAT-U03-C02": "Polynomials",
  "G10-MAT-U03-C03": "Pair of Linear Equations in Two Variables",
  "G10-MAT-U03-C04": "Quadratic Equations",
  "G10-MAT-U03-C05": "Arithmetic Progressions",
  "G10-MAT-U03-C06": "Triangles",
  "G10-MAT-U03-C07": "Coordinate Geometry",
  "G10-MAT-U03-C08": "Introduction to Trigonometry",
  "G10-MAT-U03-C09": "Some Applications of Trigonometry",
  "G10-MAT-U03-C10": "Circles",
  "G10-MAT-U03-C11": "Areas Related to Circles",
  "G10-MAT-U03-C12": "Surface Areas and Volumes",
  "G10-MAT-U03-C13": "Statistics",
  "G10-MAT-U03-C14": "Probability",
  "G10-MAT-U03-C15": "Appendix 1: Proofs in Mathematics",
  "G10-MAT-U03-C16": "Appendix 2: Mathematical Modelling",
  "G10-MAT-U04-C01": "Real Numbers",
  "G10-MAT-U04-C02": "Polynomials",
  "G10-MAT-U04-C03": "Pair of Linear Equations in Two Variables",
  "G10-MAT-U04-C04": "Quadratic Equations",
  "G10-MAT-U04-C05": "Arithmetic Progressions",
  "G10-MAT-U04-C06": "Triangles",
  "G10-MAT-U04-C07": "Coordinate Geometry",
  "G10-MAT-U04-C08": "Introduction to Trigonometry",
  "G10-MAT-U04-C09": "Some Applications of Trigonometry",
  "G10-MAT-U04-C10": "Circles",
  "G10-MAT-U04-C11": "Areas Related to Circles",
  "G10-MAT-U04-C12": "Surface Areas and Volumes",
  "G10-MAT-U04-C13": "Statistics",
  "G10-MAT-U04-C14": "Probability",
  "G10-MAT-U04-C15": "Appendix 1: Proofs in Mathematics",
  "G10-MAT-U04-C16": "Appendix 2: Mathematical Modelling",
  "G10-MAT-U05-C01": "Real Numbers",
  "G10-MAT-U05-C02": "Polynomials",
  "G10-MAT-U05-C03": "Pair of Linear Equations in Two Variables",
  "G10-MAT-U05-C04": "Quadratic Equations",
  "G10-MAT-U05-C05": "Arithmetic Progressions",
  "G10-MAT-U05-C06": "Triangles",
  "G10-MAT-U05-C07": "Coordinate Geometry",
  "G10-MAT-U05-C08": "Introduction to Trigonometry",
  "G10-MAT-U05-C09": "Some Applications of Trigonometry",
  "G10-MAT-U05-C10": "Circles",
  "G10-MAT-U05-C11": "Areas Related to Circles",
  "G10-MAT-U05-C12": "Surface Areas and Volumes",
  "G10-MAT-U05-C13": "Statistics",
  "G10-MAT-U05-C14": "Probability",
  "G10-MAT-U05-C15": "Appendix 1: Proofs in Mathematics",
  "G10-MAT-U05-C16": "Appendix 2: Mathematical Modelling",
  "G10-SCI-U01-C01": "Chemical Reactions and Equations",
  "G10-SCI-U01-C02": "Acids, Bases and Salts",
  "G10-SCI-U01-C03": "Metals and Non-metals",
  "G10-SCI-U01-C04": "Carbon and its Compounds",
  "G10-SCI-U01-C05": "Life Processes",
  "G10-SCI-U01-C06": "Control and Coordination",
  "G10-SCI-U01-C07": "How do Organisms Reproduce?",
  "G10-SCI-U01-C08": "Heredity",
  "G10-SCI-U01-C09": "Light – Reflection and Refraction",
  "G10-SCI-U01-C10": "The Human Eye and the Colourful World",
  "G10-SCI-U01-C11": "Electricity",
  "G10-SCI-U01-C12": "Magnetic Effects of Electric Current",
  "G10-SCI-U01-C13": "Our Environment",
  "G10-SCI-U02-C01": "Chemical Reactions and Equations",
  "G10-SCI-U02-C02": "Acids, Bases and Salts",
  "G10-SCI-U02-C03": "Metals and Non-metals",
  "G10-SCI-U02-C04": "Carbon and its Compounds",
  "G10-SCI-U02-C05": "Life Processes",
  "G10-SCI-U02-C06": "Control and Coordination",
  "G10-SCI-U02-C07": "How do Organisms Reproduce?",
  "G10-SCI-U02-C08": "Heredity",
  "G10-SCI-U02-C09": "Light – Reflection and Refraction",
  "G10-SCI-U02-C10": "The Human Eye and the Colourful World",
  "G10-SCI-U02-C11": "Electricity",
  "G10-SCI-U02-C12": "Magnetic Effects of Electric Current",
  "G10-SCI-U02-C13": "Our Environment",
  "G10-SCI-U03-C01": "Chemical Reactions and Equations",
  "G10-SCI-U03-C02": "Acids, Bases and Salts",
  "G10-SCI-U03-C03": "Metals and Non-metals",
  "G10-SCI-U03-C04": "Carbon and its Compounds",
  "G10-SCI-U03-C05": "Life Processes",
  "G10-SCI-U03-C06": "Control and Coordination",
  "G10-SCI-U03-C07": "How do Organisms Reproduce?",
  "G10-SCI-U03-C08": "Heredity",
  "G10-SCI-U03-C09": "Light – Reflection and Refraction",
  "G10-SCI-U03-C10": "The Human Eye and the Colourful World",
  "G10-SCI-U03-C11": "Electricity",
  "G10-SCI-U03-C12": "Magnetic Effects of Electric Current",
  "G10-SCI-U03-C13": "Our Environment",
  "G10-SCI-U04-C01": "Chemical Reactions and Equations",
  "G10-SCI-U04-C02": "Acids, Bases and Salts",
  "G10-SCI-U04-C03": "Metals and Non-metals",
  "G10-SCI-U04-C04": "Carbon and its Compounds",
  "G10-SCI-U04-C05": "Life Processes",
  "G10-SCI-U04-C06": "Control and Coordination",
  "G10-SCI-U04-C07": "How do Organisms Reproduce?",
  "G10-SCI-U04-C08": "Heredity",
  "G10-SCI-U04-C09": "Light – Reflection and Refraction",
  "G10-SCI-U04-C10": "The Human Eye and the Colourful World",
  "G10-SCI-U04-C11": "Electricity",
  "G10-SCI-U04-C12": "Magnetic Effects of Electric Current",
  "G10-SCI-U04-C13": "Our Environment",
  "G10-SCI-U05-C01": "Chemical Reactions and Equations",
  "G10-SCI-U05-C02": "Acids, Bases and Salts",
  "G10-SCI-U05-C03": "Metals and Non-metals",
  "G10-SCI-U05-C04": "Carbon and its Compounds",
  "G10-SCI-U05-C05": "Life Processes",
  "G10-SCI-U05-C06": "Control and Coordination",
  "G10-SCI-U05-C07": "How do Organisms Reproduce?",
  "G10-SCI-U05-C08": "Heredity",
  "G10-SCI-U05-C09": "Light – Reflection and Refraction",
  "G10-SCI-U05-C10": "The Human Eye and the Colourful World",
  "G10-SCI-U05-C11": "Electricity",
  "G10-SCI-U05-C12": "Magnetic Effects of Electric Current",
  "G10-SCI-U05-C13": "Our Environment",
  "G10-SOC-U01-C01": "Resources and Development",
  "G10-SOC-U01-C02": "Forest and Wildlife Resources",
  "G10-SOC-U01-C03": "Water Resources",
  "G10-SOC-U01-C04": "Agriculture",
  "G10-SOC-U01-C05": "Minerals and Energy Resources",
  "G10-SOC-U01-C06": "Manufacturing Industries",
  "G10-SOC-U01-C07": "Lifelines of National Economy",
  "G10-SOC-U02-C01": "Resources and Development",
  "G10-SOC-U02-C02": "Forest and Wildlife Resources",
  "G10-SOC-U02-C03": "Water Resources",
  "G10-SOC-U02-C04": "Agriculture",
  "G10-SOC-U02-C05": "Minerals and Energy Resources",
  "G10-SOC-U02-C06": "Manufacturing Industries",
  "G10-SOC-U02-C07": "Lifelines of National Economy",
  "G10-SOC-U03-C01": "Resources and Development",
  "G10-SOC-U03-C02": "Forest and Wildlife Resources",
  "G10-SOC-U03-C03": "Water Resources",
  "G10-SOC-U03-C04": "Agriculture",
  "G10-SOC-U03-C05": "Minerals and Energy Resources",
  "G10-SOC-U03-C06": "Manufacturing Industries",
  "G10-SOC-U03-C07": "Lifelines of National Economy",
  "G10-SOC-U04-C01": "Resources and Development",
  "G10-SOC-U04-C02": "Forest and Wildlife Resources",
  "G10-SOC-U04-C03": "Water Resources",
  "G10-SOC-U04-C04": "Agriculture",
  "G10-SOC-U04-C05": "Minerals and Energy Resources",
  "G10-SOC-U04-C06": "Manufacturing Industries",
  "G10-SOC-U04-C07": "Lifelines of National Economy",
  "G10-SOC-U05-C01": "Resources and Development",
  "G10-SOC-U05-C02": "Forest and Wildlife Resources",
  "G10-SOC-U05-C03": "Water Resources",
  "G10-SOC-U05-C04": "Agriculture",
  "G10-SOC-U05-C05": "Minerals and Energy Resources",
  "G10-SOC-U05-C06": "Manufacturing Industries",
  "G10-SOC-U05-C07": "Lifelines of National Economy",
  "G5-ENG-Let’s Have Fun-C01": "Papa’s Spectacles",
  "G5-ENG-Let’s Have Fun-C02": "Gone with the Scooter",
  "G5-ENG-My Colourful World-C03": "The Rainbow",
  "G5-ENG-My Colourful World-C04": "The Wise Parrot",
  "G5-ENG-U01-C01": "Papa's Spectacles",
  "G5-ENG-U01-C02": "Gone with the Scooter",
  "G5-ENG-U01-C03": "The Rainbow",
  "G5-ENG-U01-C04": "The Wise Parrot",
  "G5-ENG-U01-C05": "My Frog's World",
  "G5-ENG-U01-C06": "What a Tank!",
  "G5-ENG-U01-C07": "Gilli Danda",
  "G5-ENG-U01-C08": "The Decision of the Panchayat",
  "G5-ENG-U01-C09": "Vocation",
  "G5-ENG-U01-C10": "Glass Bangles",
  "G5-ENG-U02-C01": "Papa's Spectacles",
  "G5-ENG-U02-C02": "Gone with the Scooter",
  "G5-ENG-U02-C03": "The Rainbow",
  "G5-ENG-U02-C04": "The Wise Parrot",
  "G5-ENG-U02-C05": "My Frog's World",
  "G5-ENG-U02-C06": "What a Tank!",
  "G5-ENG-U02-C07": "Gilli Danda",
  "G5-ENG-U02-C08": "The Decision of the Panchayat",
  "G5-ENG-U02-C09": "Vocation",
  "G5-ENG-U02-C10": "Glass Bangles",
  "G5-ENG-U03-C01": "Papa's Spectacles",
  "G5-ENG-U03-C02": "Gone with the Scooter",
  "G5-ENG-U03-C03": "The Rainbow",
  "G5-ENG-U03-C04": "The Wise Parrot",
  "G5-ENG-U03-C05": "My Frog's World",
  "G5-ENG-U03-C06": "What a Tank!",
  "G5-ENG-U03-C07": "Gilli Danda",
  "G5-ENG-U03-C08": "The Decision of the Panchayat",
  "G5-ENG-U03-C09": "Vocation",
  "G5-ENG-U03-C10": "Glass Bangles",
  "G5-ENG-U04-C01": "Papa's Spectacles",
  "G5-ENG-U04-C02": "Gone with the Scooter",
  "G5-ENG-U04-C03": "The Rainbow",
  "G5-ENG-U04-C04": "The Wise Parrot",
  "G5-ENG-U04-C05": "My Frog's World",
  "G5-ENG-U04-C06": "What a Tank!",
  "G5-ENG-U04-C07": "Gilli Danda",
  "G5-ENG-U04-C08": "The Decision of the Panchayat",
  "G5-ENG-U04-C09": "Vocation",
  "G5-ENG-U04-C10": "Glass Bangles",
  "G5-ENG-U05-C01": "Papa's Spectacles",
  "G5-ENG-U05-C02": "Gone with the Scooter",
  "G5-ENG-U05-C03": "The Rainbow",
  "G5-ENG-U05-C04": "The Wise Parrot",
  "G5-ENG-U05-C05": "My Frog's World",
  "G5-ENG-U05-C06": "What a Tank!",
  "G5-ENG-U05-C07": "Gilli Danda",
  "G5-ENG-U05-C08": "The Decision of the Panchayat",
  "G5-ENG-U05-C09": "Vocation",
  "G5-ENG-U05-C10": "Glass Bangles",
  "G5-ENG-Unit 1 Let's Have Fun-C01": "Papa's Spectacles",
  "G5-ENG-Unit 1 Let's Have Fun-C02": "Gone with the Scooter",
  "G5-ENG-Unit 2 Nature's Wonders-C03": "The Rainbow",
  "G5-ENG-Unit 2 Nature's Wonders-C04": "The Wise Parrot",
  "G5-ENG-Unit 3 Environment & Life-C05": "My Frog's World",
  "G5-ENG-Unit 3 Environment & Life-C06": "What a Tank!",
  "G5-ENG-Unit 4 Cultural Heritage & Games-C07": "Gilli Danda",
  "G5-ENG-Unit 4 Cultural Heritage & Games-C08": "The Decision of the Panchayat",
  "G5-ENG-Unit 5 Work & Crafts-C09": "Vocation",
  "G5-ENG-Unit 5 Work & Crafts-C10": "Glass Bangles",
  "G5-ENG-Ups and Downs-C07": "Gilli Danda",
  "G5-ENG-Ups and Downs-C08": "The Decision of the Panchayat",
  "G5-ENG-Vocations & Crafts-C09": "Vocation",
  "G5-ENG-Vocations & Crafts-C10": "Glass Bangles",
  "G5-ENG-Water and Nature-C05": "My Frog’s World",
  "G5-ENG-Water and Nature-C06": "What a Tank!",
  "G5-HIN-U01-C01": "किरन (कविता)",
  "G5-HIN-U01-C02": "न्याय की कुर्सी (कहानी / लोककथा)",
  "G5-HIN-U01-C03": "चाँद का कुर्ता (बाल कविता)",
  "G5-HIN-U01-C04": "साङकेन (सांस्कृतिक आलेख / लोक-उत्सव)",
  "G5-HIN-U01-C05": "सुंदरिया (कहानी)",
  "G5-HIN-U01-C06": "चतुर चित्रकार (हास्य कविता)",
  "G5-HIN-U01-C07": "मेरा बचपन (संस्मरण)",
  "G5-HIN-U01-C08": "काजीरंगा राष्ट्रीय उद्यान की यात्रा (यात्रा-वृत्तांत / पत्र विधा)",
  "G5-HIN-U01-C09": "न्याय (नाटक (एकांकी))",
  "G5-HIN-U01-C10": "तीन मछलियाँ (नीति-कथा (पंचतंत्र))",
  "G5-HIN-U01-C11": "हमारे ये कलामंदिर (यात्रा-आलेख / सांस्कृतिक विवरण)",
  "G5-HIN-U01-C12": "गंगा की कहानी / गगनयान (पर्यावरण निबंध व विज्ञान कथा)",
  "G5-HIN-U02-C01": "किरन (कविता)",
  "G5-HIN-U02-C02": "न्याय की कुर्सी (कहानी / लोककथा)",
  "G5-HIN-U02-C03": "चाँद का कुर्ता (बाल कविता)",
  "G5-HIN-U02-C04": "साङकेन (सांस्कृतिक आलेख / लोक-उत्सव)",
  "G5-HIN-U02-C05": "सुंदरिया (कहानी)",
  "G5-HIN-U02-C06": "चतुर चित्रकार (हास्य कविता)",
  "G5-HIN-U02-C07": "मेरा बचपन (संस्मरण)",
  "G5-HIN-U02-C08": "काजीरंगा राष्ट्रीय उद्यान की यात्रा (यात्रा-वृत्तांत / पत्र विधा)",
  "G5-HIN-U02-C09": "न्याय (नाटक (एकांकी))",
  "G5-HIN-U02-C10": "तीन मछलियाँ (नीति-कथा (पंचतंत्र))",
  "G5-HIN-U02-C11": "हमारे ये कलामंदिर (यात्रा-आलेख / सांस्कृतिक विवरण)",
  "G5-HIN-U02-C12": "गंगा की कहानी / गगनयान (पर्यावरण निबंध व विज्ञान कथा)",
  "G5-HIN-U03-C01": "किरन (कविता)",
  "G5-HIN-U03-C02": "न्याय की कुर्सी (कहानी / लोककथा)",
  "G5-HIN-U03-C03": "चाँद का कुर्ता (बाल कविता)",
  "G5-HIN-U03-C04": "साङकेन (सांस्कृतिक आलेख / लोक-उत्सव)",
  "G5-HIN-U03-C05": "सुंदरिया (कहानी)",
  "G5-HIN-U03-C06": "चतुर चित्रकार (हास्य कविता)",
  "G5-HIN-U03-C07": "मेरा बचपन (संस्मरण)",
  "G5-HIN-U03-C08": "काजीरंगा राष्ट्रीय उद्यान की यात्रा (यात्रा-वृत्तांत / पत्र विधा)",
  "G5-HIN-U03-C09": "न्याय (नाटक (एकांकी))",
  "G5-HIN-U03-C10": "तीन मछलियाँ (नीति-कथा (पंचतंत्र))",
  "G5-HIN-U03-C11": "हमारे ये कलामंदिर (यात्रा-आलेख / सांस्कृतिक विवरण)",
  "G5-HIN-U03-C12": "गंगा की कहानी / गगनयान (पर्यावरण निबंध व विज्ञान कथा)",
  "G5-HIN-U04-C01": "किरन (कविता)",
  "G5-HIN-U04-C02": "न्याय की कुर्सी (कहानी / लोककथा)",
  "G5-HIN-U04-C03": "चाँद का कुर्ता (बाल कविता)",
  "G5-HIN-U04-C04": "साङकेन (सांस्कृतिक आलेख / लोक-उत्सव)",
  "G5-HIN-U04-C05": "सुंदरिया (कहानी)",
  "G5-HIN-U04-C06": "चतुर चित्रकार (हास्य कविता)",
  "G5-HIN-U04-C07": "मेरा बचपन (संस्मरण)",
  "G5-HIN-U04-C08": "काजीरंगा राष्ट्रीय उद्यान की यात्रा (यात्रा-वृत्तांत / पत्र विधा)",
  "G5-HIN-U04-C09": "न्याय (नाटक (एकांकी))",
  "G5-HIN-U04-C10": "तीन मछलियाँ (नीति-कथा (पंचतंत्र))",
  "G5-HIN-U04-C11": "हमारे ये कलामंदिर (यात्रा-आलेख / सांस्कृतिक विवरण)",
  "G5-HIN-U04-C12": "गंगा की कहानी / गगनयान (पर्यावरण निबंध व विज्ञान कथा)",
  "G5-HIN-U05-C01": "किरन (कविता)",
  "G5-HIN-U05-C02": "न्याय की कुर्सी (कहानी / लोककथा)",
  "G5-HIN-U05-C03": "चाँद का कुर्ता (बाल कविता)",
  "G5-HIN-U05-C04": "साङकेन (सांस्कृतिक आलेख / लोक-उत्सव)",
  "G5-HIN-U05-C05": "सुंदरिया (कहानी)",
  "G5-HIN-U05-C06": "चतुर चित्रकार (हास्य कविता)",
  "G5-HIN-U05-C07": "मेरा बचपन (संस्मरण)",
  "G5-HIN-U05-C08": "काजीरंगा राष्ट्रीय उद्यान की यात्रा (यात्रा-वृत्तांत / पत्र विधा)",
  "G5-HIN-U05-C09": "न्याय (नाटक (एकांकी))",
  "G5-HIN-U05-C10": "तीन मछलियाँ (नीति-कथा (पंचतंत्र))",
  "G5-HIN-U05-C11": "हमारे ये कलामंदिर (यात्रा-आलेख / सांस्कृतिक विवरण)",
  "G5-HIN-U05-C12": "गंगा की कहानी / गगनयान (पर्यावरण निबंध व विज्ञान कथा)",
  "G5-MAT-U01-C01": "Travelling, Now and Then",
  "G5-MAT-U01-C02": "Fractions",
  "G5-MAT-U01-C03": "Angles as Turns",
  "G5-MAT-U01-C04": "We the Travellers — II",
  "G5-MAT-U01-C05": "Far and Near",
  "G5-MAT-U01-C06": "The Dairy Farm",
  "G5-MAT-U01-C07": "Shapes and Patterns",
  "G5-MAT-U01-C08": "Weight and Capacity",
  "G5-MAT-U01-C09": "Coconut Farm",
  "G5-MAT-U01-C10": "Symmetrical Designs",
  "G5-MAT-U01-C11": "Grandmother’s Quilt",
  "G5-MAT-U01-C12": "Racing Seconds",
  "G5-MAT-U01-C13": "Animal Jumps",
  "G5-MAT-U01-C14": "Maps and Locations",
  "G5-MAT-U01-C15": "Data Through Pictures",
  "G5-MAT-U02-C01": "Travelling, Now and Then",
  "G5-MAT-U02-C02": "Fractions",
  "G5-MAT-U02-C03": "Angles as Turns",
  "G5-MAT-U02-C04": "We the Travellers — II",
  "G5-MAT-U02-C05": "Far and Near",
  "G5-MAT-U02-C06": "The Dairy Farm",
  "G5-MAT-U02-C07": "Shapes and Patterns",
  "G5-MAT-U02-C08": "Weight and Capacity",
  "G5-MAT-U02-C09": "Coconut Farm",
  "G5-MAT-U02-C10": "Symmetrical Designs",
  "G5-MAT-U02-C11": "Grandmother’s Quilt",
  "G5-MAT-U02-C12": "Racing Seconds",
  "G5-MAT-U02-C13": "Animal Jumps",
  "G5-MAT-U02-C14": "Maps and Locations",
  "G5-MAT-U02-C15": "Data Through Pictures",
  "G5-MAT-U03-C01": "Travelling, Now and Then",
  "G5-MAT-U03-C02": "Fractions",
  "G5-MAT-U03-C03": "Angles as Turns",
  "G5-MAT-U03-C04": "We the Travellers — II",
  "G5-MAT-U03-C05": "Far and Near",
  "G5-MAT-U03-C06": "The Dairy Farm",
  "G5-MAT-U03-C07": "Shapes and Patterns",
  "G5-MAT-U03-C08": "Weight and Capacity",
  "G5-MAT-U03-C09": "Coconut Farm",
  "G5-MAT-U03-C10": "Symmetrical Designs",
  "G5-MAT-U03-C11": "Grandmother’s Quilt",
  "G5-MAT-U03-C12": "Racing Seconds",
  "G5-MAT-U03-C13": "Animal Jumps",
  "G5-MAT-U03-C14": "Maps and Locations",
  "G5-MAT-U03-C15": "Data Through Pictures",
  "G5-MAT-U04-C01": "Travelling, Now and Then",
  "G5-MAT-U04-C02": "Fractions",
  "G5-MAT-U04-C03": "Angles as Turns",
  "G5-MAT-U04-C04": "We the Travellers — II",
  "G5-MAT-U04-C05": "Far and Near",
  "G5-MAT-U04-C06": "The Dairy Farm",
  "G5-MAT-U04-C07": "Shapes and Patterns",
  "G5-MAT-U04-C08": "Weight and Capacity",
  "G5-MAT-U04-C09": "Coconut Farm",
  "G5-MAT-U04-C10": "Symmetrical Designs",
  "G5-MAT-U04-C11": "Grandmother’s Quilt",
  "G5-MAT-U04-C12": "Racing Seconds",
  "G5-MAT-U04-C13": "Animal Jumps",
  "G5-MAT-U04-C14": "Maps and Locations",
  "G5-MAT-U04-C15": "Data Through Pictures",
  "G5-MAT-U05-C01": "Travelling, Now and Then",
  "G5-MAT-U05-C02": "Fractions",
  "G5-MAT-U05-C03": "Angles as Turns",
  "G5-MAT-U05-C04": "We the Travellers — II",
  "G5-MAT-U05-C05": "Far and Near",
  "G5-MAT-U05-C06": "The Dairy Farm",
  "G5-MAT-U05-C07": "Shapes and Patterns",
  "G5-MAT-U05-C08": "Weight and Capacity",
  "G5-MAT-U05-C09": "Coconut Farm",
  "G5-MAT-U05-C10": "Symmetrical Designs",
  "G5-MAT-U05-C11": "Grandmother’s Quilt",
  "G5-MAT-U05-C12": "Racing Seconds",
  "G5-MAT-U05-C13": "Animal Jumps",
  "G5-MAT-U05-C14": "Maps and Locations",
  "G5-MAT-U05-C15": "Data Through Pictures",
  "G5-SCI-Biodiversity & Indigenous Knowledge-C06": "Some Unique Places",
  "G5-SCI-Energy Forms & Sustainability-C07": "Energy — How Things Work",
  "G5-SCI-Food Science, Microbes & Health-C03": "The Mystery of Food",
  "G5-SCI-Global Ecosystems & Philosophy-C10": "Earth — Our Shared Home",
  "G5-SCI-National Identity & Diversity-C05": "Our Vibrant Country",
  "G5-SCI-Natural Resources & Ecosystems-C01": "Water — The Essence of Life",
  "G5-SCI-Natural Rhythms & Astronomy-C09": "Rhythms of Nature",
  "G5-SCI-River Topography & Ecosystems-C02": "Journey of a River",
  "G5-SCI-School Community & Green Campus-C04": "Our School — A Happy Place",
  "G5-SCI-Textiles & Manufacturing-C08": "Clothes — How Things are Made",
  "G5-SCI-U01-C01": "Water — The Essence of Life",
  "G5-SCI-U01-C02": "Journey of a River",
  "G5-SCI-U01-C03": "The Mystery of Food",
  "G5-SCI-U01-C04": "Our School — A Happy Place",
  "G5-SCI-U01-C05": "Our Vibrant Country",
  "G5-SCI-U01-C06": "Some Unique Places",
  "G5-SCI-U01-C07": "Energy — How Things Work",
  "G5-SCI-U01-C08": "Clothes — How Things Are Made",
  "G5-SCI-U01-C09": "Rhythms of Nature",
  "G5-SCI-U01-C10": "Earth — Our Shared Home",
  "G5-SCI-U02-C01": "Water — The Essence of Life",
  "G5-SCI-U02-C02": "Journey of a River",
  "G5-SCI-U02-C03": "The Mystery of Food",
  "G5-SCI-U02-C04": "Our School — A Happy Place",
  "G5-SCI-U02-C05": "Our Vibrant Country",
  "G5-SCI-U02-C06": "Some Unique Places",
  "G5-SCI-U02-C07": "Energy — How Things Work",
  "G5-SCI-U02-C08": "Clothes — How Things Are Made",
  "G5-SCI-U02-C09": "Rhythms of Nature",
  "G5-SCI-U02-C10": "Earth — Our Shared Home",
  "G5-SCI-U03-C01": "Water — The Essence of Life",
  "G5-SCI-U03-C02": "Journey of a River",
  "G5-SCI-U03-C03": "The Mystery of Food",
  "G5-SCI-U03-C04": "Our School — A Happy Place",
  "G5-SCI-U03-C05": "Our Vibrant Country",
  "G5-SCI-U03-C06": "Some Unique Places",
  "G5-SCI-U03-C07": "Energy — How Things Work",
  "G5-SCI-U03-C08": "Clothes — How Things Are Made",
  "G5-SCI-U03-C09": "Rhythms of Nature",
  "G5-SCI-U03-C10": "Earth — Our Shared Home",
  "G5-SCI-U04-C01": "Water — The Essence of Life",
  "G5-SCI-U04-C02": "Journey of a River",
  "G5-SCI-U04-C03": "The Mystery of Food",
  "G5-SCI-U04-C04": "Our School — A Happy Place",
  "G5-SCI-U04-C05": "Our Vibrant Country",
  "G5-SCI-U04-C06": "Some Unique Places",
  "G5-SCI-U04-C07": "Energy — How Things Work",
  "G5-SCI-U04-C08": "Clothes — How Things Are Made",
  "G5-SCI-U04-C09": "Rhythms of Nature",
  "G5-SCI-U04-C10": "Earth — Our Shared Home",
  "G5-SCI-U05-C01": "Water — The Essence of Life",
  "G5-SCI-U05-C02": "Journey of a River",
  "G5-SCI-U05-C03": "The Mystery of Food",
  "G5-SCI-U05-C04": "Our School — A Happy Place",
  "G5-SCI-U05-C05": "Our Vibrant Country",
  "G5-SCI-U05-C06": "Some Unique Places",
  "G5-SCI-U05-C07": "Energy — How Things Work",
  "G5-SCI-U05-C08": "Clothes — How Things Are Made",
  "G5-SCI-U05-C09": "Rhythms of Nature",
  "G5-SCI-U05-C10": "Earth — Our Shared Home",
  "G6-ENG-U01-C01": "A Bottle of Dew",
  "G6-ENG-U01-C02": "The Raven and the Fox",
  "G6-ENG-U01-C03": "Rama to the Rescue",
  "G6-ENG-U01-C04": "The Unlikely Best Friends",
  "G6-ENG-U01-C05": "A Friend's Prayer",
  "G6-ENG-U01-C06": "The Chair",
  "G6-ENG-U01-C07": "Neem Baba",
  "G6-ENG-U01-C08": "What a Bird Thought",
  "G6-ENG-U01-C09": "Change of Heart",
  "G6-ENG-U01-C10": "The Winner",
  "G6-ENG-U01-C11": "Yoga–a Way of Life",
  "G6-ENG-U01-C12": "Kalakritiyon ka Bharat",
  "G6-ENG-U01-C13": "The Kites",
  "G6-ENG-U01-C14": "Ila Sachani: Embroidering Dreams with Her Feet",
  "G6-ENG-U01-C15": "Spices that Heal Us",
  "G6-ENG-U01-C16": "National War Memorial",
  "G6-ENG-U02-C01": "A Bottle of Dew",
  "G6-ENG-U02-C02": "The Raven and the Fox",
  "G6-ENG-U02-C03": "Rama to the Rescue",
  "G6-ENG-U02-C04": "The Unlikely Best Friends",
  "G6-ENG-U02-C05": "A Friend's Prayer",
  "G6-ENG-U02-C06": "The Chair",
  "G6-ENG-U02-C07": "Neem Baba",
  "G6-ENG-U02-C08": "What a Bird Thought",
  "G6-ENG-U02-C09": "Change of Heart",
  "G6-ENG-U02-C10": "The Winner",
  "G6-ENG-U02-C11": "Yoga–a Way of Life",
  "G6-ENG-U02-C12": "Kalakritiyon ka Bharat",
  "G6-ENG-U02-C13": "The Kites",
  "G6-ENG-U02-C14": "Ila Sachani: Embroidering Dreams with Her Feet",
  "G6-ENG-U02-C15": "Spices that Heal Us",
  "G6-ENG-U02-C16": "National War Memorial",
  "G6-ENG-U03-C01": "A Bottle of Dew",
  "G6-ENG-U03-C02": "The Raven and the Fox",
  "G6-ENG-U03-C03": "Rama to the Rescue",
  "G6-ENG-U03-C04": "The Unlikely Best Friends",
  "G6-ENG-U03-C05": "A Friend's Prayer",
  "G6-ENG-U03-C06": "The Chair",
  "G6-ENG-U03-C07": "Neem Baba",
  "G6-ENG-U03-C08": "What a Bird Thought",
  "G6-ENG-U03-C09": "Change of Heart",
  "G6-ENG-U03-C10": "The Winner",
  "G6-ENG-U03-C11": "Yoga–a Way of Life",
  "G6-ENG-U03-C12": "Kalakritiyon ka Bharat",
  "G6-ENG-U03-C13": "The Kites",
  "G6-ENG-U03-C14": "Ila Sachani: Embroidering Dreams with Her Feet",
  "G6-ENG-U03-C15": "Spices that Heal Us",
  "G6-ENG-U03-C16": "National War Memorial",
  "G6-ENG-U04-C01": "A Bottle of Dew",
  "G6-ENG-U04-C02": "The Raven and the Fox",
  "G6-ENG-U04-C03": "Rama to the Rescue",
  "G6-ENG-U04-C04": "The Unlikely Best Friends",
  "G6-ENG-U04-C05": "A Friend's Prayer",
  "G6-ENG-U04-C06": "The Chair",
  "G6-ENG-U04-C07": "Neem Baba",
  "G6-ENG-U04-C08": "What a Bird Thought",
  "G6-ENG-U04-C09": "Change of Heart",
  "G6-ENG-U04-C10": "The Winner",
  "G6-ENG-U04-C11": "Yoga–a Way of Life",
  "G6-ENG-U04-C12": "Kalakritiyon ka Bharat",
  "G6-ENG-U04-C13": "The Kites",
  "G6-ENG-U04-C14": "Ila Sachani: Embroidering Dreams with Her Feet",
  "G6-ENG-U04-C15": "Spices that Heal Us",
  "G6-ENG-U04-C16": "National War Memorial",
  "G6-ENG-U05-C01": "A Bottle of Dew",
  "G6-ENG-U05-C02": "The Raven and the Fox",
  "G6-ENG-U05-C03": "Rama to the Rescue",
  "G6-ENG-U05-C04": "The Unlikely Best Friends",
  "G6-ENG-U05-C05": "A Friend's Prayer",
  "G6-ENG-U05-C06": "The Chair",
  "G6-ENG-U05-C07": "Neem Baba",
  "G6-ENG-U05-C08": "What a Bird Thought",
  "G6-ENG-U05-C09": "Change of Heart",
  "G6-ENG-U05-C10": "The Winner",
  "G6-ENG-U05-C11": "Yoga–a Way of Life",
  "G6-ENG-U05-C12": "Kalakritiyon ka Bharat",
  "G6-ENG-U05-C13": "The Kites",
  "G6-ENG-U05-C14": "Ila Sachani: Embroidering Dreams with Her Feet",
  "G6-ENG-U05-C15": "Spices that Heal Us",
  "G6-ENG-U05-C16": "National War Memorial",
  "G6-ENG-Unit 1 Fables and Folk Tales-C01": "A Bottle of Dew",
  "G6-ENG-Unit 1 Fables and Folk Tales-C02": "The Raven and the Fox",
  "G6-ENG-Unit 1 Fables and Folk Tales-C03": "Rama to the Rescue",
  "G6-ENG-Unit 2 Friendship-C04": "The Unlikely Best Friends",
  "G6-ENG-Unit 2 Friendship-C05": "A Friend's Prayer",
  "G6-ENG-Unit 2 Friendship-C06": "The Chair",
  "G6-ENG-Unit 3 Nurturing Nature-C07": "Neem Baba",
  "G6-ENG-Unit 3 Nurturing Nature-C08": "What a Bird Thought",
  "G6-ENG-Unit 3 Nurturing Nature-C15": "Spices that Heal Us",
  "G6-ENG-Unit 4 Sports and Wellness-C09": "Change of Heart",
  "G6-ENG-Unit 4 Sports and Wellness-C10": "The Winner",
  "G6-ENG-Unit 4 Sports and Wellness-C11": "Yoga–a Way of Life",
  "G6-ENG-Unit 5 Culture and Tradition-C12": "Kalakritiyon ka Bharat",
  "G6-ENG-Unit 5 Culture and Tradition-C13": "The Kites",
  "G6-ENG-Unit 5 Culture and Tradition-C14": "Ila Sachani: Embroidering Dreams with Her Feet",
  "G6-ENG-Unit 5 Culture and Tradition-C16": "National War Memorial",
  "G6-HIN-U01-C01": "मातृभूमि",
  "G6-HIN-U01-C02": "गोल",
  "G6-HIN-U01-C03": "पहली बूँद",
  "G6-HIN-U01-C04": "हार की जीत",
  "G6-HIN-U01-C05": "रहीम के दोहे",
  "G6-HIN-U01-C06": "मेरी माँ",
  "G6-HIN-U01-C07": "जलाते चलो",
  "G6-HIN-U01-C08": "समरिया और बिहू नृत्य",
  "G6-HIN-U01-C09": "मैया मैं नहिं माखन खायो",
  "G6-HIN-U01-C10": "परीक्षा",
  "G6-HIN-U01-C11": "चेतक की वीरता",
  "G6-HIN-U01-C12": "हिंद महासागर में छोटा-सा हिंदुस्तान",
  "G6-HIN-U01-C13": "पेड़ की बात",
  "G6-HIN-U02-C01": "मातृभूमि",
  "G6-HIN-U02-C02": "गोल",
  "G6-HIN-U02-C03": "पहली बूँद",
  "G6-HIN-U02-C04": "हार की जीत",
  "G6-HIN-U02-C05": "रहीम के दोहे",
  "G6-HIN-U02-C06": "मेरी माँ",
  "G6-HIN-U02-C07": "जलाते चलो",
  "G6-HIN-U02-C08": "समरिया और बिहू नृत्य",
  "G6-HIN-U02-C09": "मैया मैं नहिं माखन खायो",
  "G6-HIN-U02-C10": "परीक्षा",
  "G6-HIN-U02-C11": "चेतक की वीरता",
  "G6-HIN-U02-C12": "हिंद महासागर में छोटा-सा हिंदुस्तान",
  "G6-HIN-U02-C13": "पेड़ की बात",
  "G6-HIN-U03-C01": "मातृभूमि",
  "G6-HIN-U03-C02": "गोल",
  "G6-HIN-U03-C03": "पहली बूँद",
  "G6-HIN-U03-C04": "हार की जीत",
  "G6-HIN-U03-C05": "रहीम के दोहे",
  "G6-HIN-U03-C06": "मेरी माँ",
  "G6-HIN-U03-C07": "जलाते चलो",
  "G6-HIN-U03-C08": "समरिया और बिहू नृत्य",
  "G6-HIN-U03-C09": "मैया मैं नहिं माखन खायो",
  "G6-HIN-U03-C10": "परीक्षा",
  "G6-HIN-U03-C11": "चेतक की वीरता",
  "G6-HIN-U03-C12": "हिंद महासागर में छोटा-सा हिंदुस्तान",
  "G6-HIN-U03-C13": "पेड़ की बात",
  "G6-HIN-U04-C01": "मातृभूमि",
  "G6-HIN-U04-C02": "गोल",
  "G6-HIN-U04-C03": "पहली बूँद",
  "G6-HIN-U04-C04": "हार की जीत",
  "G6-HIN-U04-C05": "रहीम के दोहे",
  "G6-HIN-U04-C06": "मेरी माँ",
  "G6-HIN-U04-C07": "जलाते चलो",
  "G6-HIN-U04-C08": "समरिया और बिहू नृत्य",
  "G6-HIN-U04-C09": "मैया मैं नहिं माखन खायो",
  "G6-HIN-U04-C10": "परीक्षा",
  "G6-HIN-U04-C11": "चेतक की वीरता",
  "G6-HIN-U04-C12": "हिंद महासागर में छोटा-सा हिंदुस्तान",
  "G6-HIN-U04-C13": "पेड़ की बात",
  "G6-HIN-U05-C01": "मातृभूमि",
  "G6-HIN-U05-C02": "गोल",
  "G6-HIN-U05-C03": "पहली बूँद",
  "G6-HIN-U05-C04": "हार की जीत",
  "G6-HIN-U05-C05": "रहीम के दोहे",
  "G6-HIN-U05-C06": "मेरी माँ",
  "G6-HIN-U05-C07": "जलाते चलो",
  "G6-HIN-U05-C08": "समरिया और बिहू नृत्य",
  "G6-HIN-U05-C09": "मैया मैं नहिं माखन खायो",
  "G6-HIN-U05-C10": "परीक्षा",
  "G6-HIN-U05-C11": "चेतक की वीरता",
  "G6-HIN-U05-C12": "हिंद महासागर में छोटा-सा हिंदुस्तान",
  "G6-HIN-U05-C13": "पेड़ की बात",
  "G6-MAT-U01-C01": "Patterns in Mathematics",
  "G6-MAT-U01-C02": "Lines and Angles",
  "G6-MAT-U01-C03": "Number Play",
  "G6-MAT-U01-C04": "Data Handling and Presentation",
  "G6-MAT-U01-C05": "Prime Time",
  "G6-MAT-U01-C06": "Perimeter and Area",
  "G6-MAT-U01-C07": "Fractions",
  "G6-MAT-U01-C08": "Playing with Constructions",
  "G6-MAT-U01-C09": "Symmetry",
  "G6-MAT-U01-C10": "The Other Side of Zero",
  "G6-MAT-U02-C01": "Patterns in Mathematics",
  "G6-MAT-U02-C02": "Lines and Angles",
  "G6-MAT-U02-C03": "Number Play",
  "G6-MAT-U02-C04": "Data Handling and Presentation",
  "G6-MAT-U02-C05": "Prime Time",
  "G6-MAT-U02-C06": "Perimeter and Area",
  "G6-MAT-U02-C07": "Fractions",
  "G6-MAT-U02-C08": "Playing with Constructions",
  "G6-MAT-U02-C09": "Symmetry",
  "G6-MAT-U02-C10": "The Other Side of Zero",
  "G6-MAT-U03-C01": "Patterns in Mathematics",
  "G6-MAT-U03-C02": "Lines and Angles",
  "G6-MAT-U03-C03": "Number Play",
  "G6-MAT-U03-C04": "Data Handling and Presentation",
  "G6-MAT-U03-C05": "Prime Time",
  "G6-MAT-U03-C06": "Perimeter and Area",
  "G6-MAT-U03-C07": "Fractions",
  "G6-MAT-U03-C08": "Playing with Constructions",
  "G6-MAT-U03-C09": "Symmetry",
  "G6-MAT-U03-C10": "The Other Side of Zero",
  "G6-MAT-U04-C01": "Patterns in Mathematics",
  "G6-MAT-U04-C02": "Lines and Angles",
  "G6-MAT-U04-C03": "Number Play",
  "G6-MAT-U04-C04": "Data Handling and Presentation",
  "G6-MAT-U04-C05": "Prime Time",
  "G6-MAT-U04-C06": "Perimeter and Area",
  "G6-MAT-U04-C07": "Fractions",
  "G6-MAT-U04-C08": "Playing with Constructions",
  "G6-MAT-U04-C09": "Symmetry",
  "G6-MAT-U04-C10": "The Other Side of Zero",
  "G6-MAT-U05-C01": "Patterns in Mathematics",
  "G6-MAT-U05-C02": "Lines and Angles",
  "G6-MAT-U05-C03": "Number Play",
  "G6-MAT-U05-C04": "Data Handling and Presentation",
  "G6-MAT-U05-C05": "Prime Time",
  "G6-MAT-U05-C06": "Perimeter and Area",
  "G6-MAT-U05-C07": "Fractions",
  "G6-MAT-U05-C08": "Playing with Constructions",
  "G6-MAT-U05-C09": "Symmetry",
  "G6-MAT-U05-C10": "The Other Side of Zero",
  "G6-SCI-U01-C01": "Chapter 1: Scientific Method & Inquiry",
  "G6-SCI-U01-C02": "Chapter 2: Plant & Animal Diversity",
  "G6-SCI-U01-C03": "Chapter 3: Essential Nutrients & Millets",
  "G6-SCI-U01-C04": "Chapter 4: Magnetic Field & Directive Poles",
  "G6-SCI-U01-C05": "Chapter 5: Length Measurement & Motion",
  "G6-SCI-U01-C06": "Chapter 6: Material Properties & Matter",
  "G6-SCI-U01-C07": "Chapter 7: Thermometers & Temperature",
  "G6-SCI-U01-C08": "Chapter 8: States of Water & Water Cycle",
  "G6-SCI-U01-C09": "Chapter 9: Separation of Substances",
  "G6-SCI-U01-C10": "Chapter 10: Living Traits & Germination",
  "G6-SCI-U01-C11": "Chapter 11: Earth's Natural Treasures",
  "G6-SCI-U01-C12": "Chapter 12: Celestial Objects & Solar System",
  "G6-SCI-U02-C01": "Chapter 1: Scientific Method & Inquiry",
  "G6-SCI-U02-C02": "Chapter 2: Plant & Animal Diversity",
  "G6-SCI-U02-C03": "Chapter 3: Essential Nutrients & Millets",
  "G6-SCI-U02-C04": "Chapter 4: Magnetic Field & Directive Poles",
  "G6-SCI-U02-C05": "Chapter 5: Length Measurement & Motion",
  "G6-SCI-U02-C06": "Chapter 6: Material Properties & Matter",
  "G6-SCI-U02-C07": "Chapter 7: Thermometers & Temperature",
  "G6-SCI-U02-C08": "Chapter 8: States of Water & Water Cycle",
  "G6-SCI-U02-C09": "Chapter 9: Separation of Substances",
  "G6-SCI-U02-C10": "Chapter 10: Living Traits & Germination",
  "G6-SCI-U02-C11": "Chapter 11: Earth's Natural Treasures",
  "G6-SCI-U02-C12": "Chapter 12: Celestial Objects & Solar System",
  "G6-SCI-U03-C01": "Chapter 1: Scientific Method & Inquiry",
  "G6-SCI-U03-C02": "Chapter 2: Plant & Animal Diversity",
  "G6-SCI-U03-C03": "Chapter 3: Essential Nutrients & Millets",
  "G6-SCI-U03-C04": "Chapter 4: Magnetic Field & Directive Poles",
  "G6-SCI-U03-C05": "Chapter 5: Length Measurement & Motion",
  "G6-SCI-U03-C06": "Chapter 6: Material Properties & Matter",
  "G6-SCI-U03-C07": "Chapter 7: Thermometers & Temperature",
  "G6-SCI-U03-C08": "Chapter 8: States of Water & Water Cycle",
  "G6-SCI-U03-C09": "Chapter 9: Separation of Substances",
  "G6-SCI-U03-C10": "Chapter 10: Living Traits & Germination",
  "G6-SCI-U03-C11": "Chapter 11: Earth's Natural Treasures",
  "G6-SCI-U03-C12": "Chapter 12: Celestial Objects & Solar System",
  "G6-SCI-U04-C01": "Chapter 1: Scientific Method & Inquiry",
  "G6-SCI-U04-C02": "Chapter 2: Plant & Animal Diversity",
  "G6-SCI-U04-C03": "Chapter 3: Essential Nutrients & Millets",
  "G6-SCI-U04-C04": "Chapter 4: Magnetic Field & Directive Poles",
  "G6-SCI-U04-C05": "Chapter 5: Length Measurement & Motion",
  "G6-SCI-U04-C06": "Chapter 6: Material Properties & Matter",
  "G6-SCI-U04-C07": "Chapter 7: Thermometers & Temperature",
  "G6-SCI-U04-C08": "Chapter 8: States of Water & Water Cycle",
  "G6-SCI-U04-C09": "Chapter 9: Separation of Substances",
  "G6-SCI-U04-C10": "Chapter 10: Living Traits & Germination",
  "G6-SCI-U04-C11": "Chapter 11: Earth's Natural Treasures",
  "G6-SCI-U04-C12": "Chapter 12: Celestial Objects & Solar System",
  "G6-SCI-U05-C01": "Chapter 1: Scientific Method & Inquiry",
  "G6-SCI-U05-C02": "Chapter 2: Plant & Animal Diversity",
  "G6-SCI-U05-C03": "Chapter 3: Essential Nutrients & Millets",
  "G6-SCI-U05-C04": "Chapter 4: Magnetic Field & Directive Poles",
  "G6-SCI-U05-C05": "Chapter 5: Length Measurement & Motion",
  "G6-SCI-U05-C06": "Chapter 6: Material Properties & Matter",
  "G6-SCI-U05-C07": "Chapter 7: Thermometers & Temperature",
  "G6-SCI-U05-C08": "Chapter 8: States of Water & Water Cycle",
  "G6-SCI-U05-C09": "Chapter 9: Separation of Substances",
  "G6-SCI-U05-C10": "Chapter 10: Living Traits & Germination",
  "G6-SCI-U05-C11": "Chapter 11: Earth's Natural Treasures",
  "G6-SCI-U05-C12": "Chapter 12: Celestial Objects & Solar System",
  "G6-SOC-U01-C01": "Social Chapter 1",
  "G6-SOC-U01-C02": "Oceans and Continents",
  "G6-SOC-U01-C03": "Landforms and Life",
  "G6-SOC-U01-C04": "Timeline and Sources of History",
  "G6-SOC-U01-C05": "India, That Is Bharat",
  "G6-SOC-U01-C06": "The Beginnings of Indian Civilisation",
  "G6-SOC-U01-C07": "India's Cultural Roots",
  "G6-SOC-U01-C08": "Unity in Diversity, or 'Many in the One'",
  "G6-SOC-U01-C09": "Family and Community",
  "G6-SOC-U01-C10": "Grassroots Democracy – Part 1 (Governance)",
  "G6-SOC-U01-C11": "Grassroots Democracy – Part 2 (Local Government in Rural Areas)",
  "G6-SOC-U01-C12": "Grassroots Democracy – Part 3 (Local Government in Urban Areas)",
  "G6-SOC-U01-C13": "The Value of Work",
  "G6-SOC-U01-C14": "Economic Activities Around Us",
  "G6-SOC-U02-C01": "Social Chapter 1",
  "G6-SOC-U02-C02": "Oceans and Continents",
  "G6-SOC-U02-C03": "Landforms and Life",
  "G6-SOC-U02-C04": "Timeline and Sources of History",
  "G6-SOC-U02-C05": "India, That Is Bharat",
  "G6-SOC-U02-C06": "The Beginnings of Indian Civilisation",
  "G6-SOC-U02-C07": "India's Cultural Roots",
  "G6-SOC-U02-C08": "Unity in Diversity, or 'Many in the One'",
  "G6-SOC-U02-C09": "Family and Community",
  "G6-SOC-U02-C10": "Grassroots Democracy – Part 1 (Governance)",
  "G6-SOC-U02-C11": "Grassroots Democracy – Part 2 (Local Government in Rural Areas)",
  "G6-SOC-U02-C12": "Grassroots Democracy – Part 3 (Local Government in Urban Areas)",
  "G6-SOC-U02-C13": "The Value of Work",
  "G6-SOC-U02-C14": "Economic Activities Around Us",
  "G6-SOC-U03-C01": "Social Chapter 1",
  "G6-SOC-U03-C02": "Oceans and Continents",
  "G6-SOC-U03-C03": "Landforms and Life",
  "G6-SOC-U03-C04": "Timeline and Sources of History",
  "G6-SOC-U03-C05": "India, That Is Bharat",
  "G6-SOC-U03-C06": "The Beginnings of Indian Civilisation",
  "G6-SOC-U03-C07": "India's Cultural Roots",
  "G6-SOC-U03-C08": "Unity in Diversity, or 'Many in the One'",
  "G6-SOC-U03-C09": "Family and Community",
  "G6-SOC-U03-C10": "Grassroots Democracy – Part 1 (Governance)",
  "G6-SOC-U03-C11": "Grassroots Democracy – Part 2 (Local Government in Rural Areas)",
  "G6-SOC-U03-C12": "Grassroots Democracy – Part 3 (Local Government in Urban Areas)",
  "G6-SOC-U03-C13": "The Value of Work",
  "G6-SOC-U03-C14": "Economic Activities Around Us",
  "G6-SOC-U04-C01": "Social Chapter 1",
  "G6-SOC-U04-C02": "Oceans and Continents",
  "G6-SOC-U04-C03": "Landforms and Life",
  "G6-SOC-U04-C04": "Timeline and Sources of History",
  "G6-SOC-U04-C05": "India, That Is Bharat",
  "G6-SOC-U04-C06": "The Beginnings of Indian Civilisation",
  "G6-SOC-U04-C07": "India's Cultural Roots",
  "G6-SOC-U04-C08": "Unity in Diversity, or 'Many in the One'",
  "G6-SOC-U04-C09": "Family and Community",
  "G6-SOC-U04-C10": "Grassroots Democracy – Part 1 (Governance)",
  "G6-SOC-U04-C11": "Grassroots Democracy – Part 2 (Local Government in Rural Areas)",
  "G6-SOC-U04-C12": "Grassroots Democracy – Part 3 (Local Government in Urban Areas)",
  "G6-SOC-U04-C13": "The Value of Work",
  "G6-SOC-U04-C14": "Economic Activities Around Us",
  "G6-SOC-U05-C01": "Social Chapter 1",
  "G6-SOC-U05-C02": "Oceans and Continents",
  "G6-SOC-U05-C03": "Landforms and Life",
  "G6-SOC-U05-C04": "Timeline and Sources of History",
  "G6-SOC-U05-C05": "India, That Is Bharat",
  "G6-SOC-U05-C06": "The Beginnings of Indian Civilisation",
  "G6-SOC-U05-C07": "India's Cultural Roots",
  "G6-SOC-U05-C08": "Unity in Diversity, or 'Many in the One'",
  "G6-SOC-U05-C09": "Family and Community",
  "G6-SOC-U05-C10": "Grassroots Democracy – Part 1 (Governance)",
  "G6-SOC-U05-C11": "Grassroots Democracy – Part 2 (Local Government in Rural Areas)",
  "G6-SOC-U05-C12": "Grassroots Democracy – Part 3 (Local Government in Urban Areas)",
  "G6-SOC-U05-C13": "The Value of Work",
  "G6-SOC-U05-C14": "Economic Activities Around Us",
  "G7-ENG-U01-C01": "Unit 1: Learning Together (The Day the River Spoke & Try Again)",
  "G7-ENG-U01-C02": "Unit 2: Wit and Humour (Animals, Birds, and Dr. Dolittle & A Funny Man)",
  "G7-ENG-U01-C03": "Unit 3: Dreams and Discoveries (My Brother's Great Invention & Paper Boats)",
  "G7-ENG-U01-C04": "Unit 4: Travel and Adventure (The Tunnel by Ruskin Bond & Travel)",
  "G7-ENG-U01-C05": "Unit 5: Bravehearts (A Homage to Our Brave Soldiers & My Dear Soldiers)",
  "G7-ENG-U02-C01": "Unit 1: Learning Together (The Day the River Spoke & Try Again)",
  "G7-ENG-U02-C02": "Unit 2: Wit and Humour (Animals, Birds, and Dr. Dolittle & A Funny Man)",
  "G7-ENG-U02-C03": "Unit 3: Dreams and Discoveries (My Brother's Great Invention & Paper Boats)",
  "G7-ENG-U02-C04": "Unit 4: Travel and Adventure (The Tunnel by Ruskin Bond & Travel)",
  "G7-ENG-U02-C05": "Unit 5: Bravehearts (A Homage to Our Brave Soldiers & My Dear Soldiers)",
  "G7-ENG-U03-C01": "Unit 1: Learning Together (The Day the River Spoke & Try Again)",
  "G7-ENG-U03-C02": "Unit 2: Wit and Humour (Animals, Birds, and Dr. Dolittle & A Funny Man)",
  "G7-ENG-U03-C03": "Unit 3: Dreams and Discoveries (My Brother's Great Invention & Paper Boats)",
  "G7-ENG-U03-C04": "Unit 4: Travel and Adventure (The Tunnel by Ruskin Bond & Travel)",
  "G7-ENG-U03-C05": "Unit 5: Bravehearts (A Homage to Our Brave Soldiers & My Dear Soldiers)",
  "G7-ENG-U04-C01": "Unit 1: Learning Together (The Day the River Spoke & Try Again)",
  "G7-ENG-U04-C02": "Unit 2: Wit and Humour (Animals, Birds, and Dr. Dolittle & A Funny Man)",
  "G7-ENG-U04-C03": "Unit 3: Dreams and Discoveries (My Brother's Great Invention & Paper Boats)",
  "G7-ENG-U04-C04": "Unit 4: Travel and Adventure (The Tunnel by Ruskin Bond & Travel)",
  "G7-ENG-U04-C05": "Unit 5: Bravehearts (A Homage to Our Brave Soldiers & My Dear Soldiers)",
  "G7-ENG-U05-C01": "Unit 1: Learning Together (The Day the River Spoke & Try Again)",
  "G7-ENG-U05-C02": "Unit 2: Wit and Humour (Animals, Birds, and Dr. Dolittle & A Funny Man)",
  "G7-ENG-U05-C03": "Unit 3: Dreams and Discoveries (My Brother's Great Invention & Paper Boats)",
  "G7-ENG-U05-C04": "Unit 4: Travel and Adventure (The Tunnel by Ruskin Bond & Travel)",
  "G7-ENG-U05-C05": "Unit 5: Bravehearts (A Homage to Our Brave Soldiers & My Dear Soldiers)",
  "G7-HIN-U01-C01": "माँ, कह एक कहानी",
  "G7-HIN-U01-C02": "चतुर बालक",
  "G7-HIN-U01-C03": "फूल और काँटा",
  "G7-HIN-U01-C04": "पानी ले पानी",
  "G7-HIN-U01-C05": "नहीं होना बीमार",
  "G7-HIN-U01-C06": "गिरधर कविराय की कुंडलियाँ",
  "G7-HIN-U01-C07": "वर्षा-बहार",
  "G7-HIN-U01-C08": "बिरजू महाराज से साक्षात्कार",
  "G7-HIN-U01-C09": "चिड़िया",
  "G7-HIN-U01-C10": "मीरा के पद",
  "G7-HIN-U02-C01": "माँ, कह एक कहानी",
  "G7-HIN-U02-C02": "चतुर बालक",
  "G7-HIN-U02-C03": "फूल और काँटा",
  "G7-HIN-U02-C04": "पानी ले पानी",
  "G7-HIN-U02-C05": "नहीं होना बीमार",
  "G7-HIN-U02-C06": "गिरधर कविराय की कुंडलियाँ",
  "G7-HIN-U02-C07": "वर्षा-बहार",
  "G7-HIN-U02-C08": "बिरजू महाराज से साक्षात्कार",
  "G7-HIN-U02-C09": "चिड़िया",
  "G7-HIN-U02-C10": "मीरा के पद",
  "G7-HIN-U03-C01": "माँ, कह एक कहानी",
  "G7-HIN-U03-C02": "चतुर बालक",
  "G7-HIN-U03-C03": "फूल और काँटा",
  "G7-HIN-U03-C04": "पानी ले पानी",
  "G7-HIN-U03-C05": "नहीं होना बीमार",
  "G7-HIN-U03-C06": "गिरधर कविराय की कुंडलियाँ",
  "G7-HIN-U03-C07": "वर्षा-बहार",
  "G7-HIN-U03-C08": "बिरजू महाराज से साक्षात्कार",
  "G7-HIN-U03-C09": "चिड़िया",
  "G7-HIN-U03-C10": "मीरा के पद",
  "G7-HIN-U04-C01": "माँ, कह एक कहानी",
  "G7-HIN-U04-C02": "चतुर बालक",
  "G7-HIN-U04-C03": "फूल और काँटा",
  "G7-HIN-U04-C04": "पानी ले पानी",
  "G7-HIN-U04-C05": "नहीं होना बीमार",
  "G7-HIN-U04-C06": "गिरधर कविराय की कुंडलियाँ",
  "G7-HIN-U04-C07": "वर्षा-बहार",
  "G7-HIN-U04-C08": "बिरजू महाराज से साक्षात्कार",
  "G7-HIN-U04-C09": "चिड़िया",
  "G7-HIN-U04-C10": "मीरा के पद",
  "G7-HIN-U05-C01": "माँ, कह एक कहानी",
  "G7-HIN-U05-C02": "चतुर बालक",
  "G7-HIN-U05-C03": "फूल और काँटा",
  "G7-HIN-U05-C04": "पानी ले पानी",
  "G7-HIN-U05-C05": "नहीं होना बीमार",
  "G7-HIN-U05-C06": "गिरधर कविराय की कुंडलियाँ",
  "G7-HIN-U05-C07": "वर्षा-बहार",
  "G7-HIN-U05-C08": "बिरजू महाराज से साक्षात्कार",
  "G7-HIN-U05-C09": "चिड़िया",
  "G7-HIN-U05-C10": "मीरा के पद",
  "G7-MAT-U01-C01": "Large Numbers Around Us",
  "G7-MAT-U01-C02": "Arithmetic Expressions",
  "G7-MAT-U01-C03": "A Peek Beyond the Point",
  "G7-MAT-U01-C04": "Expressions using Letter-Numbers",
  "G7-MAT-U01-C05": "Parallel and Intersecting Lines",
  "G7-MAT-U01-C06": "Number Play",
  "G7-MAT-U01-C07": "A Tale of Three Intersecting Lines",
  "G7-MAT-U01-C08": "Working with Fractions",
  "G7-MAT-U02-C01": "Large Numbers Around Us",
  "G7-MAT-U02-C02": "Arithmetic Expressions",
  "G7-MAT-U02-C03": "A Peek Beyond the Point",
  "G7-MAT-U02-C04": "Expressions using Letter-Numbers",
  "G7-MAT-U02-C05": "Parallel and Intersecting Lines",
  "G7-MAT-U02-C06": "Number Play",
  "G7-MAT-U02-C07": "A Tale of Three Intersecting Lines",
  "G7-MAT-U02-C08": "Working with Fractions",
  "G7-MAT-U03-C01": "Large Numbers Around Us",
  "G7-MAT-U03-C02": "Arithmetic Expressions",
  "G7-MAT-U03-C03": "A Peek Beyond the Point",
  "G7-MAT-U03-C04": "Expressions using Letter-Numbers",
  "G7-MAT-U03-C05": "Parallel and Intersecting Lines",
  "G7-MAT-U03-C06": "Number Play",
  "G7-MAT-U03-C07": "A Tale of Three Intersecting Lines",
  "G7-MAT-U03-C08": "Working with Fractions",
  "G7-MAT-U04-C01": "Large Numbers Around Us",
  "G7-MAT-U04-C02": "Arithmetic Expressions",
  "G7-MAT-U04-C03": "A Peek Beyond the Point",
  "G7-MAT-U04-C04": "Expressions using Letter-Numbers",
  "G7-MAT-U04-C05": "Parallel and Intersecting Lines",
  "G7-MAT-U04-C06": "Number Play",
  "G7-MAT-U04-C07": "A Tale of Three Intersecting Lines",
  "G7-MAT-U04-C08": "Working with Fractions",
  "G7-MAT-U05-C01": "Large Numbers Around Us",
  "G7-MAT-U05-C02": "Arithmetic Expressions",
  "G7-MAT-U05-C03": "A Peek Beyond the Point",
  "G7-MAT-U05-C04": "Expressions using Letter-Numbers",
  "G7-MAT-U05-C05": "Parallel and Intersecting Lines",
  "G7-MAT-U05-C06": "Number Play",
  "G7-MAT-U05-C07": "A Tale of Three Intersecting Lines",
  "G7-MAT-U05-C08": "Working with Fractions",
  "G7-SCI-U01-C01": "Science Chapter 1",
  "G7-SCI-U01-C02": "Exploring Substances: Acidic, Basic, and Neutral",
  "G7-SCI-U01-C03": "Electricity: Circuits and their Components",
  "G7-SCI-U01-C04": "The World of Metals and Non-metals",
  "G7-SCI-U01-C05": "Changes Around Us: Physical and Chemical",
  "G7-SCI-U01-C06": "Adolescence: A Stage of Growth and Change",
  "G7-SCI-U01-C07": "Heat Transfer in Nature",
  "G7-SCI-U01-C08": "Measurement of Time and Motion",
  "G7-SCI-U01-C09": "Life Processes in Animals",
  "G7-SCI-U01-C10": "Life Processes in Plants",
  "G7-SCI-U01-C11": "Light: Shadows and Reflections",
  "G7-SCI-U01-C12": "Earth, Moon, and the Sun",
  "G7-SCI-U02-C01": "Science Chapter 1",
  "G7-SCI-U02-C02": "Exploring Substances: Acidic, Basic, and Neutral",
  "G7-SCI-U02-C03": "Electricity: Circuits and their Components",
  "G7-SCI-U02-C04": "The World of Metals and Non-metals",
  "G7-SCI-U02-C05": "Changes Around Us: Physical and Chemical",
  "G7-SCI-U02-C06": "Adolescence: A Stage of Growth and Change",
  "G7-SCI-U02-C07": "Heat Transfer in Nature",
  "G7-SCI-U02-C08": "Measurement of Time and Motion",
  "G7-SCI-U02-C09": "Life Processes in Animals",
  "G7-SCI-U02-C10": "Life Processes in Plants",
  "G7-SCI-U02-C11": "Light: Shadows and Reflections",
  "G7-SCI-U02-C12": "Earth, Moon, and the Sun",
  "G7-SCI-U03-C01": "Science Chapter 1",
  "G7-SCI-U03-C02": "Exploring Substances: Acidic, Basic, and Neutral",
  "G7-SCI-U03-C03": "Electricity: Circuits and their Components",
  "G7-SCI-U03-C04": "The World of Metals and Non-metals",
  "G7-SCI-U03-C05": "Changes Around Us: Physical and Chemical",
  "G7-SCI-U03-C06": "Adolescence: A Stage of Growth and Change",
  "G7-SCI-U03-C07": "Heat Transfer in Nature",
  "G7-SCI-U03-C08": "Measurement of Time and Motion",
  "G7-SCI-U03-C09": "Life Processes in Animals",
  "G7-SCI-U03-C10": "Life Processes in Plants",
  "G7-SCI-U03-C11": "Light: Shadows and Reflections",
  "G7-SCI-U03-C12": "Earth, Moon, and the Sun",
  "G7-SCI-U04-C01": "Science Chapter 1",
  "G7-SCI-U04-C02": "Exploring Substances: Acidic, Basic, and Neutral",
  "G7-SCI-U04-C03": "Electricity: Circuits and their Components",
  "G7-SCI-U04-C04": "The World of Metals and Non-metals",
  "G7-SCI-U04-C05": "Changes Around Us: Physical and Chemical",
  "G7-SCI-U04-C06": "Adolescence: A Stage of Growth and Change",
  "G7-SCI-U04-C07": "Heat Transfer in Nature",
  "G7-SCI-U04-C08": "Measurement of Time and Motion",
  "G7-SCI-U04-C09": "Life Processes in Animals",
  "G7-SCI-U04-C10": "Life Processes in Plants",
  "G7-SCI-U04-C11": "Light: Shadows and Reflections",
  "G7-SCI-U04-C12": "Earth, Moon, and the Sun",
  "G7-SCI-U05-C01": "Science Chapter 1",
  "G7-SCI-U05-C02": "Exploring Substances: Acidic, Basic, and Neutral",
  "G7-SCI-U05-C03": "Electricity: Circuits and their Components",
  "G7-SCI-U05-C04": "The World of Metals and Non-metals",
  "G7-SCI-U05-C05": "Changes Around Us: Physical and Chemical",
  "G7-SCI-U05-C06": "Adolescence: A Stage of Growth and Change",
  "G7-SCI-U05-C07": "Heat Transfer in Nature",
  "G7-SCI-U05-C08": "Measurement of Time and Motion",
  "G7-SCI-U05-C09": "Life Processes in Animals",
  "G7-SCI-U05-C10": "Life Processes in Plants",
  "G7-SCI-U05-C11": "Light: Shadows and Reflections",
  "G7-SCI-U05-C12": "Earth, Moon, and the Sun",
  "G7-SOC-U01-C01": "Geographical Diversity of India",
  "G7-SOC-U01-C02": "Understanding the Weather",
  "G7-SOC-U01-C03": "Climates of India",
  "G7-SOC-U01-C04": "New Beginnings: Cities and States",
  "G7-SOC-U01-C05": "The Rise of Empires",
  "G7-SOC-U01-C06": "The Age of Reorganisation",
  "G7-SOC-U01-C07": "The Gupta Era: An Age of Tireless Creativity",
  "G7-SOC-U01-C08": "How the Land Becomes Sacred",
  "G7-SOC-U01-C09": "From the Rulers to the Ruled: Types of Governments",
  "G7-SOC-U01-C10": "The Constitution of India — An Introduction",
  "G7-SOC-U01-C11": "From Barter to Money",
  "G7-SOC-U01-C12": "Understanding Markets",
  "G7-SOC-U02-C01": "Geographical Diversity of India",
  "G7-SOC-U02-C02": "Understanding the Weather",
  "G7-SOC-U02-C03": "Climates of India",
  "G7-SOC-U02-C04": "New Beginnings: Cities and States",
  "G7-SOC-U02-C05": "The Rise of Empires",
  "G7-SOC-U02-C06": "The Age of Reorganisation",
  "G7-SOC-U02-C07": "The Gupta Era: An Age of Tireless Creativity",
  "G7-SOC-U02-C08": "How the Land Becomes Sacred",
  "G7-SOC-U02-C09": "From the Rulers to the Ruled: Types of Governments",
  "G7-SOC-U02-C10": "The Constitution of India — An Introduction",
  "G7-SOC-U02-C11": "From Barter to Money",
  "G7-SOC-U02-C12": "Understanding Markets",
  "G7-SOC-U03-C01": "Geographical Diversity of India",
  "G7-SOC-U03-C02": "Understanding the Weather",
  "G7-SOC-U03-C03": "Climates of India",
  "G7-SOC-U03-C04": "New Beginnings: Cities and States",
  "G7-SOC-U03-C05": "The Rise of Empires",
  "G7-SOC-U03-C06": "The Age of Reorganisation",
  "G7-SOC-U03-C07": "The Gupta Era: An Age of Tireless Creativity",
  "G7-SOC-U03-C08": "How the Land Becomes Sacred",
  "G7-SOC-U03-C09": "From the Rulers to the Ruled: Types of Governments",
  "G7-SOC-U03-C10": "The Constitution of India — An Introduction",
  "G7-SOC-U03-C11": "From Barter to Money",
  "G7-SOC-U03-C12": "Understanding Markets",
  "G7-SOC-U04-C01": "Geographical Diversity of India",
  "G7-SOC-U04-C02": "Understanding the Weather",
  "G7-SOC-U04-C03": "Climates of India",
  "G7-SOC-U04-C04": "New Beginnings: Cities and States",
  "G7-SOC-U04-C05": "The Rise of Empires",
  "G7-SOC-U04-C06": "The Age of Reorganisation",
  "G7-SOC-U04-C07": "The Gupta Era: An Age of Tireless Creativity",
  "G7-SOC-U04-C08": "How the Land Becomes Sacred",
  "G7-SOC-U04-C09": "From the Rulers to the Ruled: Types of Governments",
  "G7-SOC-U04-C10": "The Constitution of India — An Introduction",
  "G7-SOC-U04-C11": "From Barter to Money",
  "G7-SOC-U04-C12": "Understanding Markets",
  "G7-SOC-U05-C01": "Geographical Diversity of India",
  "G7-SOC-U05-C02": "Understanding the Weather",
  "G7-SOC-U05-C03": "Climates of India",
  "G7-SOC-U05-C04": "New Beginnings: Cities and States",
  "G7-SOC-U05-C05": "The Rise of Empires",
  "G7-SOC-U05-C06": "The Age of Reorganisation",
  "G7-SOC-U05-C07": "The Gupta Era: An Age of Tireless Creativity",
  "G7-SOC-U05-C08": "How the Land Becomes Sacred",
  "G7-SOC-U05-C09": "From the Rulers to the Ruled: Types of Governments",
  "G7-SOC-U05-C10": "The Constitution of India — An Introduction",
  "G7-SOC-U05-C11": "From Barter to Money",
  "G7-SOC-U05-C12": "Understanding Markets",
  "G8-ENG-U01-C01": "The Wit that Won Hearts",
  "G8-ENG-U01-C02": "A Concrete Example",
  "G8-ENG-U01-C03": "Wisdom Paves the Way",
  "G8-ENG-U01-C04": "A Tale of Valour: Major Somnath Sharma and the Battle of Badgam",
  "G8-ENG-U01-C05": "Somebody's Mother",
  "G8-ENG-U01-C06": "Verghese Kurien — I Too Had A Dream",
  "G8-ENG-U01-C07": "The Case of the Fifth Word",
  "G8-ENG-U01-C08": "The Magic Brush of Dreams",
  "G8-ENG-U01-C09": "Spectacular Wonders",
  "G8-ENG-U01-C10": "The Cherry Tree",
  "G8-ENG-U01-C11": "Harvest Hymn",
  "G8-ENG-U01-C12": "Waiting for the Rain",
  "G8-ENG-U01-C13": "Feathered Friend",
  "G8-ENG-U01-C14": "Magnifying Glass",
  "G8-ENG-U01-C15": "Bibha Chowdhuri: The Beam of Light that Lit the Path for Women in Indian Science",
  "G8-ENG-U02-C01": "The Wit that Won Hearts",
  "G8-ENG-U02-C02": "A Concrete Example",
  "G8-ENG-U02-C03": "Wisdom Paves the Way",
  "G8-ENG-U02-C04": "A Tale of Valour: Major Somnath Sharma and the Battle of Badgam",
  "G8-ENG-U02-C05": "Somebody's Mother",
  "G8-ENG-U02-C06": "Verghese Kurien — I Too Had A Dream",
  "G8-ENG-U02-C07": "The Case of the Fifth Word",
  "G8-ENG-U02-C08": "The Magic Brush of Dreams",
  "G8-ENG-U02-C09": "Spectacular Wonders",
  "G8-ENG-U02-C10": "The Cherry Tree",
  "G8-ENG-U02-C11": "Harvest Hymn",
  "G8-ENG-U02-C12": "Waiting for the Rain",
  "G8-ENG-U02-C13": "Feathered Friend",
  "G8-ENG-U02-C14": "Magnifying Glass",
  "G8-ENG-U02-C15": "Bibha Chowdhuri: The Beam of Light that Lit the Path for Women in Indian Science",
  "G8-ENG-U03-C01": "The Wit that Won Hearts",
  "G8-ENG-U03-C02": "A Concrete Example",
  "G8-ENG-U03-C03": "Wisdom Paves the Way",
  "G8-ENG-U03-C04": "A Tale of Valour: Major Somnath Sharma and the Battle of Badgam",
  "G8-ENG-U03-C05": "Somebody's Mother",
  "G8-ENG-U03-C06": "Verghese Kurien — I Too Had A Dream",
  "G8-ENG-U03-C07": "The Case of the Fifth Word",
  "G8-ENG-U03-C08": "The Magic Brush of Dreams",
  "G8-ENG-U03-C09": "Spectacular Wonders",
  "G8-ENG-U03-C10": "The Cherry Tree",
  "G8-ENG-U03-C11": "Harvest Hymn",
  "G8-ENG-U03-C12": "Waiting for the Rain",
  "G8-ENG-U03-C13": "Feathered Friend",
  "G8-ENG-U03-C14": "Magnifying Glass",
  "G8-ENG-U03-C15": "Bibha Chowdhuri: The Beam of Light that Lit the Path for Women in Indian Science",
  "G8-ENG-U04-C01": "The Wit that Won Hearts",
  "G8-ENG-U04-C02": "A Concrete Example",
  "G8-ENG-U04-C03": "Wisdom Paves the Way",
  "G8-ENG-U04-C04": "A Tale of Valour: Major Somnath Sharma and the Battle of Badgam",
  "G8-ENG-U04-C05": "Somebody's Mother",
  "G8-ENG-U04-C06": "Verghese Kurien — I Too Had A Dream",
  "G8-ENG-U04-C07": "The Case of the Fifth Word",
  "G8-ENG-U04-C08": "The Magic Brush of Dreams",
  "G8-ENG-U04-C09": "Spectacular Wonders",
  "G8-ENG-U04-C10": "The Cherry Tree",
  "G8-ENG-U04-C11": "Harvest Hymn",
  "G8-ENG-U04-C12": "Waiting for the Rain",
  "G8-ENG-U04-C13": "Feathered Friend",
  "G8-ENG-U04-C14": "Magnifying Glass",
  "G8-ENG-U04-C15": "Bibha Chowdhuri: The Beam of Light that Lit the Path for Women in Indian Science",
  "G8-ENG-U05-C01": "The Wit that Won Hearts",
  "G8-ENG-U05-C02": "A Concrete Example",
  "G8-ENG-U05-C03": "Wisdom Paves the Way",
  "G8-ENG-U05-C04": "A Tale of Valour: Major Somnath Sharma and the Battle of Badgam",
  "G8-ENG-U05-C05": "Somebody's Mother",
  "G8-ENG-U05-C06": "Verghese Kurien — I Too Had A Dream",
  "G8-ENG-U05-C07": "The Case of the Fifth Word",
  "G8-ENG-U05-C08": "The Magic Brush of Dreams",
  "G8-ENG-U05-C09": "Spectacular Wonders",
  "G8-ENG-U05-C10": "The Cherry Tree",
  "G8-ENG-U05-C11": "Harvest Hymn",
  "G8-ENG-U05-C12": "Waiting for the Rain",
  "G8-ENG-U05-C13": "Feathered Friend",
  "G8-ENG-U05-C14": "Magnifying Glass",
  "G8-ENG-U05-C15": "Bibha Chowdhuri: The Beam of Light that Lit the Path for Women in Indian Science",
  "G8-ENG-Unit 1 Wit and Wisdom-C01": "The Wit that Won Hearts",
  "G8-ENG-Unit 1 Wit and Wisdom-C02": "A Concrete Example",
  "G8-ENG-Unit 1 Wit and Wisdom-C03": "Wisdom Paves the Way",
  "G8-ENG-Unit 2 Values and Dispositions-C04": "A Tale of Valour: Major Somnath Sharma and the Battle of Badgam",
  "G8-ENG-Unit 2 Values and Dispositions-C05": "Somebody's Mother",
  "G8-ENG-Unit 2 Values and Dispositions-C06": "Verghese Kurien — I Too Had A Dream",
  "G8-ENG-Unit 3 Mystery and Magic-C07": "The Case of the Fifth Word",
  "G8-ENG-Unit 3 Mystery and Magic-C08": "The Magic Brush of Dreams",
  "G8-ENG-Unit 3 Mystery and Magic-C09": "Spectacular Wonders",
  "G8-ENG-Unit 4 Environment-C10": "The Cherry Tree",
  "G8-ENG-Unit 4 Environment-C11": "Harvest Hymn",
  "G8-ENG-Unit 4 Environment-C12": "Waiting for the Rain",
  "G8-ENG-Unit 5 Science and Curiosity-C13": "Feathered Friend",
  "G8-ENG-Unit 5 Science and Curiosity-C14": "Magnifying Glass",
  "G8-ENG-Unit 5 Science and Curiosity-C15": "Bibha Chowdhuri: The Beam of Light that Lit the Path for Women in Indian Science",
  "G8-HIN-U01-C01": "स्वदेश (Swadesh)",
  "G8-HIN-U01-C02": "दो गौरैया / मित्रलाभ (Do Gauraiya / Mitralabh)",
  "G8-HIN-U01-C03": "एक आशीर्वाद (Ek Aashirwad)",
  "G8-HIN-U01-C04": "हरिद्वार (Haridwar)",
  "G8-HIN-U01-C05": "कबीर के दोहे (Kabir ke Dohe)",
  "G8-HIN-U01-C06": "एक टोकरी भर मिट्टी (Ek Tokri Bhar Mitti)",
  "G8-HIN-U01-C07": "मत बाँधो (Mat Bandho)",
  "G8-HIN-U01-C08": "नए मेहमान (Naye Mehman)",
  "G8-HIN-U01-C09": "आदमी का अनुपात (Aadmi ka Anupat)",
  "G8-HIN-U01-C10": "तरुण के स्वप्न (Tarun ke Swapna)",
  "G8-HIN-U02-C01": "स्वदेश (Swadesh)",
  "G8-HIN-U02-C02": "दो गौरैया / मित्रलाभ (Do Gauraiya / Mitralabh)",
  "G8-HIN-U02-C03": "एक आशीर्वाद (Ek Aashirwad)",
  "G8-HIN-U02-C04": "हरिद्वार (Haridwar)",
  "G8-HIN-U02-C05": "कबीर के दोहे (Kabir ke Dohe)",
  "G8-HIN-U02-C06": "एक टोकरी भर मिट्टी (Ek Tokri Bhar Mitti)",
  "G8-HIN-U02-C07": "मत बाँधो (Mat Bandho)",
  "G8-HIN-U02-C08": "नए मेहमान (Naye Mehman)",
  "G8-HIN-U02-C09": "आदमी का अनुपात (Aadmi ka Anupat)",
  "G8-HIN-U02-C10": "तरुण के स्वप्न (Tarun ke Swapna)",
  "G8-HIN-U03-C01": "स्वदेश (Swadesh)",
  "G8-HIN-U03-C02": "दो गौरैया / मित्रलाभ (Do Gauraiya / Mitralabh)",
  "G8-HIN-U03-C03": "एक आशीर्वाद (Ek Aashirwad)",
  "G8-HIN-U03-C04": "हरिद्वार (Haridwar)",
  "G8-HIN-U03-C05": "कबीर के दोहे (Kabir ke Dohe)",
  "G8-HIN-U03-C06": "एक टोकरी भर मिट्टी (Ek Tokri Bhar Mitti)",
  "G8-HIN-U03-C07": "मत बाँधो (Mat Bandho)",
  "G8-HIN-U03-C08": "नए मेहमान (Naye Mehman)",
  "G8-HIN-U03-C09": "आदमी का अनुपात (Aadmi ka Anupat)",
  "G8-HIN-U03-C10": "तरुण के स्वप्न (Tarun ke Swapna)",
  "G8-HIN-U04-C01": "स्वदेश (Swadesh)",
  "G8-HIN-U04-C02": "दो गौरैया / मित्रलाभ (Do Gauraiya / Mitralabh)",
  "G8-HIN-U04-C03": "एक आशीर्वाद (Ek Aashirwad)",
  "G8-HIN-U04-C04": "हरिद्वार (Haridwar)",
  "G8-HIN-U04-C05": "कबीर के दोहे (Kabir ke Dohe)",
  "G8-HIN-U04-C06": "एक टोकरी भर मिट्टी (Ek Tokri Bhar Mitti)",
  "G8-HIN-U04-C07": "मत बाँधो (Mat Bandho)",
  "G8-HIN-U04-C08": "नए मेहमान (Naye Mehman)",
  "G8-HIN-U04-C09": "आदमी का अनुपात (Aadmi ka Anupat)",
  "G8-HIN-U04-C10": "तरुण के स्वप्न (Tarun ke Swapna)",
  "G8-HIN-U05-C01": "स्वदेश (Swadesh)",
  "G8-HIN-U05-C02": "दो गौरैया / मित्रलाभ (Do Gauraiya / Mitralabh)",
  "G8-HIN-U05-C03": "एक आशीर्वाद (Ek Aashirwad)",
  "G8-HIN-U05-C04": "हरिद्वार (Haridwar)",
  "G8-HIN-U05-C05": "कबीर के दोहे (Kabir ke Dohe)",
  "G8-HIN-U05-C06": "एक टोकरी भर मिट्टी (Ek Tokri Bhar Mitti)",
  "G8-HIN-U05-C07": "मत बाँधो (Mat Bandho)",
  "G8-HIN-U05-C08": "नए मेहमान (Naye Mehman)",
  "G8-HIN-U05-C09": "आदमी का अनुपात (Aadmi ka Anupat)",
  "G8-HIN-U05-C10": "तरुण के स्वप्न (Tarun ke Swapna)",
  "G8-MAT-U01-C01": "A Square and A Cube",
  "G8-MAT-U01-C02": "Power Play",
  "G8-MAT-U01-C03": "A Story of Numbers",
  "G8-MAT-U01-C04": "Quadrilaterals",
  "G8-MAT-U01-C05": "Number Play",
  "G8-MAT-U01-C06": "We Distribute, Yet Things Multiply",
  "G8-MAT-U01-C07": "Proportional Reasoning-1",
  "G8-MAT-U02-C01": "A Square and A Cube",
  "G8-MAT-U02-C02": "Power Play",
  "G8-MAT-U02-C03": "A Story of Numbers",
  "G8-MAT-U02-C04": "Quadrilaterals",
  "G8-MAT-U02-C05": "Number Play",
  "G8-MAT-U02-C06": "We Distribute, Yet Things Multiply",
  "G8-MAT-U02-C07": "Proportional Reasoning-1",
  "G8-MAT-U03-C01": "A Square and A Cube",
  "G8-MAT-U03-C02": "Power Play",
  "G8-MAT-U03-C03": "A Story of Numbers",
  "G8-MAT-U03-C04": "Quadrilaterals",
  "G8-MAT-U03-C05": "Number Play",
  "G8-MAT-U03-C06": "We Distribute, Yet Things Multiply",
  "G8-MAT-U03-C07": "Proportional Reasoning-1",
  "G8-MAT-U04-C01": "A Square and A Cube",
  "G8-MAT-U04-C02": "Power Play",
  "G8-MAT-U04-C03": "A Story of Numbers",
  "G8-MAT-U04-C04": "Quadrilaterals",
  "G8-MAT-U04-C05": "Number Play",
  "G8-MAT-U04-C06": "We Distribute, Yet Things Multiply",
  "G8-MAT-U04-C07": "Proportional Reasoning-1",
  "G8-MAT-U05-C01": "A Square and A Cube",
  "G8-MAT-U05-C02": "Power Play",
  "G8-MAT-U05-C03": "A Story of Numbers",
  "G8-MAT-U05-C04": "Quadrilaterals",
  "G8-MAT-U05-C05": "Number Play",
  "G8-MAT-U05-C06": "We Distribute, Yet Things Multiply",
  "G8-MAT-U05-C07": "Proportional Reasoning-1",
  "G8-SCI-U01-C01": "Exploring the Investigative World of Science",
  "G8-SCI-U01-C02": "The Invisible Living World: Beyond Our Naked Eye",
  "G8-SCI-U01-C03": "Health: The Ultimate Treasure",
  "G8-SCI-U01-C04": "Electricity: Magnetic and Heating Effects",
  "G8-SCI-U01-C05": "Exploring Forces",
  "G8-SCI-U01-C06": "Pressure, Winds, Storms, and Cyclones",
  "G8-SCI-U01-C07": "Particulate Nature of Matter",
  "G8-SCI-U01-C08": "Nature of Matter: Elements, Compounds, and Mixtures",
  "G8-SCI-U01-C09": "The Amazing World of Solutes, Solvents, and Solutions",
  "G8-SCI-U01-C10": "Light: Mirrors and Lenses",
  "G8-SCI-U01-C11": "Keeping Time with the Skies",
  "G8-SCI-U01-C12": "How Nature Works in Harmony",
  "G8-SCI-U01-C13": "Our Home: Earth, a Unique Life Sustaining Planet",
  "G8-SCI-U02-C01": "Exploring the Investigative World of Science",
  "G8-SCI-U02-C02": "The Invisible Living World: Beyond Our Naked Eye",
  "G8-SCI-U02-C03": "Health: The Ultimate Treasure",
  "G8-SCI-U02-C04": "Electricity: Magnetic and Heating Effects",
  "G8-SCI-U02-C05": "Exploring Forces",
  "G8-SCI-U02-C06": "Pressure, Winds, Storms, and Cyclones",
  "G8-SCI-U02-C07": "Particulate Nature of Matter",
  "G8-SCI-U02-C08": "Nature of Matter: Elements, Compounds, and Mixtures",
  "G8-SCI-U02-C09": "The Amazing World of Solutes, Solvents, and Solutions",
  "G8-SCI-U02-C10": "Light: Mirrors and Lenses",
  "G8-SCI-U02-C11": "Keeping Time with the Skies",
  "G8-SCI-U02-C12": "How Nature Works in Harmony",
  "G8-SCI-U02-C13": "Our Home: Earth, a Unique Life Sustaining Planet",
  "G8-SCI-U03-C01": "Exploring the Investigative World of Science",
  "G8-SCI-U03-C02": "The Invisible Living World: Beyond Our Naked Eye",
  "G8-SCI-U03-C03": "Health: The Ultimate Treasure",
  "G8-SCI-U03-C04": "Electricity: Magnetic and Heating Effects",
  "G8-SCI-U03-C05": "Exploring Forces",
  "G8-SCI-U03-C06": "Pressure, Winds, Storms, and Cyclones",
  "G8-SCI-U03-C07": "Particulate Nature of Matter",
  "G8-SCI-U03-C08": "Nature of Matter: Elements, Compounds, and Mixtures",
  "G8-SCI-U03-C09": "The Amazing World of Solutes, Solvents, and Solutions",
  "G8-SCI-U03-C10": "Light: Mirrors and Lenses",
  "G8-SCI-U03-C11": "Keeping Time with the Skies",
  "G8-SCI-U03-C12": "How Nature Works in Harmony",
  "G8-SCI-U03-C13": "Our Home: Earth, a Unique Life Sustaining Planet",
  "G8-SCI-U04-C01": "Exploring the Investigative World of Science",
  "G8-SCI-U04-C02": "The Invisible Living World: Beyond Our Naked Eye",
  "G8-SCI-U04-C03": "Health: The Ultimate Treasure",
  "G8-SCI-U04-C04": "Electricity: Magnetic and Heating Effects",
  "G8-SCI-U04-C05": "Exploring Forces",
  "G8-SCI-U04-C06": "Pressure, Winds, Storms, and Cyclones",
  "G8-SCI-U04-C07": "Particulate Nature of Matter",
  "G8-SCI-U04-C08": "Nature of Matter: Elements, Compounds, and Mixtures",
  "G8-SCI-U04-C09": "The Amazing World of Solutes, Solvents, and Solutions",
  "G8-SCI-U04-C10": "Light: Mirrors and Lenses",
  "G8-SCI-U04-C11": "Keeping Time with the Skies",
  "G8-SCI-U04-C12": "How Nature Works in Harmony",
  "G8-SCI-U04-C13": "Our Home: Earth, a Unique Life Sustaining Planet",
  "G8-SCI-U05-C01": "Exploring the Investigative World of Science",
  "G8-SCI-U05-C02": "The Invisible Living World: Beyond Our Naked Eye",
  "G8-SCI-U05-C03": "Health: The Ultimate Treasure",
  "G8-SCI-U05-C04": "Electricity: Magnetic and Heating Effects",
  "G8-SCI-U05-C05": "Exploring Forces",
  "G8-SCI-U05-C06": "Pressure, Winds, Storms, and Cyclones",
  "G8-SCI-U05-C07": "Particulate Nature of Matter",
  "G8-SCI-U05-C08": "Nature of Matter: Elements, Compounds, and Mixtures",
  "G8-SCI-U05-C09": "The Amazing World of Solutes, Solvents, and Solutions",
  "G8-SCI-U05-C10": "Light: Mirrors and Lenses",
  "G8-SCI-U05-C11": "Keeping Time with the Skies",
  "G8-SCI-U05-C12": "How Nature Works in Harmony",
  "G8-SCI-U05-C13": "Our Home: Earth, a Unique Life Sustaining Planet",
  "G8-SOC-U01-C01": "Natural Resources and Their Use",
  "G8-SOC-U01-C02": "Reshaping India’s Political Map",
  "G8-SOC-U01-C03": "The Rise of the Marathas",
  "G8-SOC-U01-C04": "The Colonial Era in India",
  "G8-SOC-U01-C05": "Universal Franchise and India’s Electoral System",
  "G8-SOC-U01-C06": "The Parliamentary System: Legislature and Executive",
  "G8-SOC-U01-C07": "Factors of Production",
  "G8-SOC-U01-C08": "Cultural Currents: 13th to 17th Centuries",
  "G8-SOC-U01-C09": "Supplementary Constitutional Front Matter & Vision",
  "G8-SOC-U01-C10": "Supplementary Multidisciplinary Glossary & Reference Archive",
  "G8-SOC-U02-C01": "Natural Resources and Their Use",
  "G8-SOC-U02-C02": "Reshaping India’s Political Map",
  "G8-SOC-U02-C03": "The Rise of the Marathas",
  "G8-SOC-U02-C04": "The Colonial Era in India",
  "G8-SOC-U02-C05": "Universal Franchise and India’s Electoral System",
  "G8-SOC-U02-C06": "The Parliamentary System: Legislature and Executive",
  "G8-SOC-U02-C07": "Factors of Production",
  "G8-SOC-U02-C08": "Cultural Currents: 13th to 17th Centuries",
  "G8-SOC-U02-C09": "Supplementary Constitutional Front Matter & Vision",
  "G8-SOC-U02-C10": "Supplementary Multidisciplinary Glossary & Reference Archive",
  "G8-SOC-U03-C01": "Natural Resources and Their Use",
  "G8-SOC-U03-C02": "Reshaping India’s Political Map",
  "G8-SOC-U03-C03": "The Rise of the Marathas",
  "G8-SOC-U03-C04": "The Colonial Era in India",
  "G8-SOC-U03-C05": "Universal Franchise and India’s Electoral System",
  "G8-SOC-U03-C06": "The Parliamentary System: Legislature and Executive",
  "G8-SOC-U03-C07": "Factors of Production",
  "G8-SOC-U03-C08": "Cultural Currents: 13th to 17th Centuries",
  "G8-SOC-U03-C09": "Supplementary Constitutional Front Matter & Vision",
  "G8-SOC-U03-C10": "Supplementary Multidisciplinary Glossary & Reference Archive",
  "G8-SOC-U04-C01": "Natural Resources and Their Use",
  "G8-SOC-U04-C02": "Reshaping India’s Political Map",
  "G8-SOC-U04-C03": "The Rise of the Marathas",
  "G8-SOC-U04-C04": "The Colonial Era in India",
  "G8-SOC-U04-C05": "Universal Franchise and India’s Electoral System",
  "G8-SOC-U04-C06": "The Parliamentary System: Legislature and Executive",
  "G8-SOC-U04-C07": "Factors of Production",
  "G8-SOC-U04-C08": "Cultural Currents: 13th to 17th Centuries",
  "G8-SOC-U04-C09": "Supplementary Constitutional Front Matter & Vision",
  "G8-SOC-U04-C10": "Supplementary Multidisciplinary Glossary & Reference Archive",
  "G8-SOC-U05-C01": "Natural Resources and Their Use",
  "G8-SOC-U05-C02": "Reshaping India’s Political Map",
  "G8-SOC-U05-C03": "The Rise of the Marathas",
  "G8-SOC-U05-C04": "The Colonial Era in India",
  "G8-SOC-U05-C05": "Universal Franchise and India’s Electoral System",
  "G8-SOC-U05-C06": "The Parliamentary System: Legislature and Executive",
  "G8-SOC-U05-C07": "Factors of Production",
  "G8-SOC-U05-C08": "Cultural Currents: 13th to 17th Centuries",
  "G8-SOC-U05-C09": "Supplementary Constitutional Front Matter & Vision",
  "G8-SOC-U05-C10": "Supplementary Multidisciplinary Glossary & Reference Archive",
  "G9-ENG-U01-C01": "English Chapter 1",
  "G9-ENG-U01-C02": "The Pot Maker & Gifts of Grace: Honouring Our Vocations",
  "G9-ENG-U01-C03": "Winds of Change & Canvas of Soil",
  "G9-ENG-U01-C04": "Vitamin-M & I Cannot Remember My Mother",
  "G9-ENG-U01-C05": "The World of Limitless Possibilities & Nine Gold Medals",
  "G9-ENG-U01-C06": "Twin Melodies & A Friend Found in Music",
  "G9-ENG-U01-C07": "Carrier of Words & Words",
  "G9-ENG-U01-C08": "Follow That Dream & Believe in Yourself",
  "G9-ENG-U02-C01": "English Chapter 1",
  "G9-ENG-U02-C02": "The Pot Maker & Gifts of Grace: Honouring Our Vocations",
  "G9-ENG-U02-C03": "Winds of Change & Canvas of Soil",
  "G9-ENG-U02-C04": "Vitamin-M & I Cannot Remember My Mother",
  "G9-ENG-U02-C05": "The World of Limitless Possibilities & Nine Gold Medals",
  "G9-ENG-U02-C06": "Twin Melodies & A Friend Found in Music",
  "G9-ENG-U02-C07": "Carrier of Words & Words",
  "G9-ENG-U02-C08": "Follow That Dream & Believe in Yourself",
  "G9-ENG-U03-C01": "English Chapter 1",
  "G9-ENG-U03-C02": "The Pot Maker & Gifts of Grace: Honouring Our Vocations",
  "G9-ENG-U03-C03": "Winds of Change & Canvas of Soil",
  "G9-ENG-U03-C04": "Vitamin-M & I Cannot Remember My Mother",
  "G9-ENG-U03-C05": "The World of Limitless Possibilities & Nine Gold Medals",
  "G9-ENG-U03-C06": "Twin Melodies & A Friend Found in Music",
  "G9-ENG-U03-C07": "Carrier of Words & Words",
  "G9-ENG-U03-C08": "Follow That Dream & Believe in Yourself",
  "G9-ENG-U04-C01": "English Chapter 1",
  "G9-ENG-U04-C02": "The Pot Maker & Gifts of Grace: Honouring Our Vocations",
  "G9-ENG-U04-C03": "Winds of Change & Canvas of Soil",
  "G9-ENG-U04-C04": "Vitamin-M & I Cannot Remember My Mother",
  "G9-ENG-U04-C05": "The World of Limitless Possibilities & Nine Gold Medals",
  "G9-ENG-U04-C06": "Twin Melodies & A Friend Found in Music",
  "G9-ENG-U04-C07": "Carrier of Words & Words",
  "G9-ENG-U04-C08": "Follow That Dream & Believe in Yourself",
  "G9-ENG-U05-C01": "English Chapter 1",
  "G9-ENG-U05-C02": "The Pot Maker & Gifts of Grace: Honouring Our Vocations",
  "G9-ENG-U05-C03": "Winds of Change & Canvas of Soil",
  "G9-ENG-U05-C04": "Vitamin-M & I Cannot Remember My Mother",
  "G9-ENG-U05-C05": "The World of Limitless Possibilities & Nine Gold Medals",
  "G9-ENG-U05-C06": "Twin Melodies & A Friend Found in Music",
  "G9-ENG-U05-C07": "Carrier of Words & Words",
  "G9-ENG-U05-C08": "Follow That Dream & Believe in Yourself",
  "G9-HIN-U01-C01": "दो बैलों की कथा",
  "G9-HIN-U01-C02": "क्या लिखूँ?",
  "G9-HIN-U01-C03": "संवादहीन",
  "G9-HIN-U01-C04": "ऐसी भी बातें होती हैं",
  "G9-HIN-U01-C05": "आखिरी चट्टान तक",
  "G9-HIN-U01-C06": "रीढ़ की हड्डी",
  "G9-HIN-U01-C07": "मैं और मेरा देश",
  "G9-HIN-U01-C08": "पद (रैदास)",
  "G9-HIN-U01-C09": "राम-लक्ष्मण-परशुराम संवाद",
  "G9-HIN-U01-C10": "भारत, जय, विजयकरे!",
  "G9-HIN-U01-C11": "झाँसी की रानी",
  "G9-HIN-U01-C12": "घर की याद",
  "G9-HIN-U02-C01": "दो बैलों की कथा",
  "G9-HIN-U02-C02": "क्या लिखूँ?",
  "G9-HIN-U02-C03": "संवादहीन",
  "G9-HIN-U02-C04": "ऐसी भी बातें होती हैं",
  "G9-HIN-U02-C05": "आखिरी चट्टान तक",
  "G9-HIN-U02-C06": "रीढ़ की हड्डी",
  "G9-HIN-U02-C07": "मैं और मेरा देश",
  "G9-HIN-U02-C08": "पद (रैदास)",
  "G9-HIN-U02-C09": "राम-लक्ष्मण-परशुराम संवाद",
  "G9-HIN-U02-C10": "भारत, जय, विजयकरे!",
  "G9-HIN-U02-C11": "झाँसी की रानी",
  "G9-HIN-U02-C12": "घर की याद",
  "G9-HIN-U03-C01": "दो बैलों की कथा",
  "G9-HIN-U03-C02": "क्या लिखूँ?",
  "G9-HIN-U03-C03": "संवादहीन",
  "G9-HIN-U03-C04": "ऐसी भी बातें होती हैं",
  "G9-HIN-U03-C05": "आखिरी चट्टान तक",
  "G9-HIN-U03-C06": "रीढ़ की हड्डी",
  "G9-HIN-U03-C07": "मैं और मेरा देश",
  "G9-HIN-U03-C08": "पद (रैदास)",
  "G9-HIN-U03-C09": "राम-लक्ष्मण-परशुराम संवाद",
  "G9-HIN-U03-C10": "भारत, जय, विजयकरे!",
  "G9-HIN-U03-C11": "झाँसी की रानी",
  "G9-HIN-U03-C12": "घर की याद",
  "G9-HIN-U04-C01": "दो बैलों की कथा",
  "G9-HIN-U04-C02": "क्या लिखूँ?",
  "G9-HIN-U04-C03": "संवादहीन",
  "G9-HIN-U04-C04": "ऐसी भी बातें होती हैं",
  "G9-HIN-U04-C05": "आखिरी चट्टान तक",
  "G9-HIN-U04-C06": "रीढ़ की हड्डी",
  "G9-HIN-U04-C07": "मैं और मेरा देश",
  "G9-HIN-U04-C08": "पद (रैदास)",
  "G9-HIN-U04-C09": "राम-लक्ष्मण-परशुराम संवाद",
  "G9-HIN-U04-C10": "भारत, जय, विजयकरे!",
  "G9-HIN-U04-C11": "झाँसी की रानी",
  "G9-HIN-U04-C12": "घर की याद",
  "G9-HIN-U05-C01": "दो बैलों की कथा",
  "G9-HIN-U05-C02": "क्या लिखूँ?",
  "G9-HIN-U05-C03": "संवादहीन",
  "G9-HIN-U05-C04": "ऐसी भी बातें होती हैं",
  "G9-HIN-U05-C05": "आखिरी चट्टान तक",
  "G9-HIN-U05-C06": "रीढ़ की हड्डी",
  "G9-HIN-U05-C07": "मैं और मेरा देश",
  "G9-HIN-U05-C08": "पद (रैदास)",
  "G9-HIN-U05-C09": "राम-लक्ष्मण-परशुराम संवाद",
  "G9-HIN-U05-C10": "भारत, जय, विजयकरे!",
  "G9-HIN-U05-C11": "झाँसी की रानी",
  "G9-HIN-U05-C12": "घर की याद",
  "G9-MAT-U01-C01": "Orienting Yourself: The Use of Coordinates",
  "G9-MAT-U01-C02": "Introduction to Linear Polynomials",
  "G9-MAT-U01-C03": "The World of Numbers",
  "G9-MAT-U01-C04": "Exploring Algebraic Identities",
  "G9-MAT-U01-C05": "I’m Up and Down, and Round and Round",
  "G9-MAT-U01-C06": "Measuring Space: Perimeter and Area",
  "G9-MAT-U01-C07": "The Mathematics of Maybe: Introduction to Probability",
  "G9-MAT-U01-C08": "Predicting What Comes Next: Exploring Sequences and Progressions",
  "G9-MAT-U01-C09": "Propositions and their Converses",
  "G9-MAT-U01-C10": "How Quantities Combine: Understanding Data",
  "G9-MAT-U01-C11": "The World of Algorithms",
  "G9-MAT-U01-C12": "Quadrilaterals",
  "G9-MAT-U01-C13": "Two Variables, One Line",
  "G9-MAT-U01-C14": "Math of Space: Surface Area and Volume",
  "G9-MAT-U02-C01": "Orienting Yourself: The Use of Coordinates",
  "G9-MAT-U02-C02": "Introduction to Linear Polynomials",
  "G9-MAT-U02-C03": "The World of Numbers",
  "G9-MAT-U02-C04": "Exploring Algebraic Identities",
  "G9-MAT-U02-C05": "I’m Up and Down, and Round and Round",
  "G9-MAT-U02-C06": "Measuring Space: Perimeter and Area",
  "G9-MAT-U02-C07": "The Mathematics of Maybe: Introduction to Probability",
  "G9-MAT-U02-C08": "Predicting What Comes Next: Exploring Sequences and Progressions",
  "G9-MAT-U02-C09": "Propositions and their Converses",
  "G9-MAT-U02-C10": "How Quantities Combine: Understanding Data",
  "G9-MAT-U02-C11": "The World of Algorithms",
  "G9-MAT-U02-C12": "Quadrilaterals",
  "G9-MAT-U02-C13": "Two Variables, One Line",
  "G9-MAT-U02-C14": "Math of Space: Surface Area and Volume",
  "G9-MAT-U03-C01": "Orienting Yourself: The Use of Coordinates",
  "G9-MAT-U03-C02": "Introduction to Linear Polynomials",
  "G9-MAT-U03-C03": "The World of Numbers",
  "G9-MAT-U03-C04": "Exploring Algebraic Identities",
  "G9-MAT-U03-C05": "I’m Up and Down, and Round and Round",
  "G9-MAT-U03-C06": "Measuring Space: Perimeter and Area",
  "G9-MAT-U03-C07": "The Mathematics of Maybe: Introduction to Probability",
  "G9-MAT-U03-C08": "Predicting What Comes Next: Exploring Sequences and Progressions",
  "G9-MAT-U03-C09": "Propositions and their Converses",
  "G9-MAT-U03-C10": "How Quantities Combine: Understanding Data",
  "G9-MAT-U03-C11": "The World of Algorithms",
  "G9-MAT-U03-C12": "Quadrilaterals",
  "G9-MAT-U03-C13": "Two Variables, One Line",
  "G9-MAT-U03-C14": "Math of Space: Surface Area and Volume",
  "G9-MAT-U04-C01": "Orienting Yourself: The Use of Coordinates",
  "G9-MAT-U04-C02": "Introduction to Linear Polynomials",
  "G9-MAT-U04-C03": "The World of Numbers",
  "G9-MAT-U04-C04": "Exploring Algebraic Identities",
  "G9-MAT-U04-C05": "I’m Up and Down, and Round and Round",
  "G9-MAT-U04-C06": "Measuring Space: Perimeter and Area",
  "G9-MAT-U04-C07": "The Mathematics of Maybe: Introduction to Probability",
  "G9-MAT-U04-C08": "Predicting What Comes Next: Exploring Sequences and Progressions",
  "G9-MAT-U04-C09": "Propositions and their Converses",
  "G9-MAT-U04-C10": "How Quantities Combine: Understanding Data",
  "G9-MAT-U04-C11": "The World of Algorithms",
  "G9-MAT-U04-C12": "Quadrilaterals",
  "G9-MAT-U04-C13": "Two Variables, One Line",
  "G9-MAT-U04-C14": "Math of Space: Surface Area and Volume",
  "G9-MAT-U05-C01": "Orienting Yourself: The Use of Coordinates",
  "G9-MAT-U05-C02": "Introduction to Linear Polynomials",
  "G9-MAT-U05-C03": "The World of Numbers",
  "G9-MAT-U05-C04": "Exploring Algebraic Identities",
  "G9-MAT-U05-C05": "I’m Up and Down, and Round and Round",
  "G9-MAT-U05-C06": "Measuring Space: Perimeter and Area",
  "G9-MAT-U05-C07": "The Mathematics of Maybe: Introduction to Probability",
  "G9-MAT-U05-C08": "Predicting What Comes Next: Exploring Sequences and Progressions",
  "G9-MAT-U05-C09": "Propositions and their Converses",
  "G9-MAT-U05-C10": "How Quantities Combine: Understanding Data",
  "G9-MAT-U05-C11": "The World of Algorithms",
  "G9-MAT-U05-C12": "Quadrilaterals",
  "G9-MAT-U05-C13": "Two Variables, One Line",
  "G9-MAT-U05-C14": "Math of Space: Surface Area and Volume",
  "G9-SCI-U01-C01": "Exploration: Entering the World of Secondary Science",
  "G9-SCI-U01-C02": "The Building Blocks of Life: Cell Structure and Function",
  "G9-SCI-U01-C03": "Tissues: Structural Organization in Plants and Animals",
  "G9-SCI-U01-C04": "Motion: Describing Position and Movement",
  "G9-SCI-U01-C05": "Is Matter Around Us Pure? Solutions, Mixtures, and Separation",
  "G9-SCI-U01-C06": "Forces and Laws of Motion",
  "G9-SCI-U01-C07": "Work, Energy, and Mechanical Systems",
  "G9-SCI-U01-C08": "Atomic Theory: Foundations of Matter",
  "G9-SCI-U01-C09": "Chemical Reactions and Conservation of Mass",
  "G9-SCI-U01-C10": "Sound: Waves, Propagation, and Acoustics",
  "G9-SCI-U01-C11": "Reproduction in Organisms",
  "G9-SCI-U01-C12": "Biodiversity and Classification of Living Organisms",
  "G9-SCI-U01-C13": "Earth as a System: Energy, Matter, and Life",
  "G9-SCI-U02-C01": "Exploration: Entering the World of Secondary Science",
  "G9-SCI-U02-C02": "The Building Blocks of Life: Cell Structure and Function",
  "G9-SCI-U02-C03": "Tissues: Structural Organization in Plants and Animals",
  "G9-SCI-U02-C04": "Motion: Describing Position and Movement",
  "G9-SCI-U02-C05": "Is Matter Around Us Pure? Solutions, Mixtures, and Separation",
  "G9-SCI-U02-C06": "Forces and Laws of Motion",
  "G9-SCI-U02-C07": "Work, Energy, and Mechanical Systems",
  "G9-SCI-U02-C08": "Atomic Theory: Foundations of Matter",
  "G9-SCI-U02-C09": "Chemical Reactions and Conservation of Mass",
  "G9-SCI-U02-C10": "Sound: Waves, Propagation, and Acoustics",
  "G9-SCI-U02-C11": "Reproduction in Organisms",
  "G9-SCI-U02-C12": "Biodiversity and Classification of Living Organisms",
  "G9-SCI-U02-C13": "Earth as a System: Energy, Matter, and Life",
  "G9-SCI-U03-C01": "Exploration: Entering the World of Secondary Science",
  "G9-SCI-U03-C02": "The Building Blocks of Life: Cell Structure and Function",
  "G9-SCI-U03-C03": "Tissues: Structural Organization in Plants and Animals",
  "G9-SCI-U03-C04": "Motion: Describing Position and Movement",
  "G9-SCI-U03-C05": "Is Matter Around Us Pure? Solutions, Mixtures, and Separation",
  "G9-SCI-U03-C06": "Forces and Laws of Motion",
  "G9-SCI-U03-C07": "Work, Energy, and Mechanical Systems",
  "G9-SCI-U03-C08": "Atomic Theory: Foundations of Matter",
  "G9-SCI-U03-C09": "Chemical Reactions and Conservation of Mass",
  "G9-SCI-U03-C10": "Sound: Waves, Propagation, and Acoustics",
  "G9-SCI-U03-C11": "Reproduction in Organisms",
  "G9-SCI-U03-C12": "Biodiversity and Classification of Living Organisms",
  "G9-SCI-U03-C13": "Earth as a System: Energy, Matter, and Life",
  "G9-SCI-U04-C01": "Exploration: Entering the World of Secondary Science",
  "G9-SCI-U04-C02": "The Building Blocks of Life: Cell Structure and Function",
  "G9-SCI-U04-C03": "Tissues: Structural Organization in Plants and Animals",
  "G9-SCI-U04-C04": "Motion: Describing Position and Movement",
  "G9-SCI-U04-C05": "Is Matter Around Us Pure? Solutions, Mixtures, and Separation",
  "G9-SCI-U04-C06": "Forces and Laws of Motion",
  "G9-SCI-U04-C07": "Work, Energy, and Mechanical Systems",
  "G9-SCI-U04-C08": "Atomic Theory: Foundations of Matter",
  "G9-SCI-U04-C09": "Chemical Reactions and Conservation of Mass",
  "G9-SCI-U04-C10": "Sound: Waves, Propagation, and Acoustics",
  "G9-SCI-U04-C11": "Reproduction in Organisms",
  "G9-SCI-U04-C12": "Biodiversity and Classification of Living Organisms",
  "G9-SCI-U04-C13": "Earth as a System: Energy, Matter, and Life",
  "G9-SCI-U05-C01": "Exploration: Entering the World of Secondary Science",
  "G9-SCI-U05-C02": "The Building Blocks of Life: Cell Structure and Function",
  "G9-SCI-U05-C03": "Tissues: Structural Organization in Plants and Animals",
  "G9-SCI-U05-C04": "Motion: Describing Position and Movement",
  "G9-SCI-U05-C05": "Is Matter Around Us Pure? Solutions, Mixtures, and Separation",
  "G9-SCI-U05-C06": "Forces and Laws of Motion",
  "G9-SCI-U05-C07": "Work, Energy, and Mechanical Systems",
  "G9-SCI-U05-C08": "Atomic Theory: Foundations of Matter",
  "G9-SCI-U05-C09": "Chemical Reactions and Conservation of Mass",
  "G9-SCI-U05-C10": "Sound: Waves, Propagation, and Acoustics",
  "G9-SCI-U05-C11": "Reproduction in Organisms",
  "G9-SCI-U05-C12": "Biodiversity and Classification of Living Organisms",
  "G9-SCI-U05-C13": "Earth as a System: Energy, Matter, and Life",
  "G9-SOC-U01-C01": "Exploring Society: India and Beyond",
  "G9-SOC-U01-C02": "The Shaping of the Earth",
  "G9-SOC-U01-C03": "Atmosphere and Climate",
  "G9-SOC-U01-C04": "Early Humans and Beginning of Civilisation",
  "G9-SOC-U01-C05": "State and Society in Ancient India (up to 1000 CE)",
  "G9-SOC-U01-C06": "Democracy in Action",
  "G9-SOC-U01-C07": "Elections and Representation",
  "G9-SOC-U01-C08": "Understanding Scarcity and Trade-offs",
  "G9-SOC-U01-C09": "Demand, Supply, and Market Equilibrium",
  "G9-SOC-U02-C01": "Exploring Society: India and Beyond",
  "G9-SOC-U02-C02": "The Shaping of the Earth",
  "G9-SOC-U02-C03": "Atmosphere and Climate",
  "G9-SOC-U02-C04": "Early Humans and Beginning of Civilisation",
  "G9-SOC-U02-C05": "State and Society in Ancient India (up to 1000 CE)",
  "G9-SOC-U02-C06": "Democracy in Action",
  "G9-SOC-U02-C07": "Elections and Representation",
  "G9-SOC-U02-C08": "Understanding Scarcity and Trade-offs",
  "G9-SOC-U02-C09": "Demand, Supply, and Market Equilibrium",
  "G9-SOC-U03-C01": "Exploring Society: India and Beyond",
  "G9-SOC-U03-C02": "The Shaping of the Earth",
  "G9-SOC-U03-C03": "Atmosphere and Climate",
  "G9-SOC-U03-C04": "Early Humans and Beginning of Civilisation",
  "G9-SOC-U03-C05": "State and Society in Ancient India (up to 1000 CE)",
  "G9-SOC-U03-C06": "Democracy in Action",
  "G9-SOC-U03-C07": "Elections and Representation",
  "G9-SOC-U03-C08": "Understanding Scarcity and Trade-offs",
  "G9-SOC-U03-C09": "Demand, Supply, and Market Equilibrium",
  "G9-SOC-U04-C01": "Exploring Society: India and Beyond",
  "G9-SOC-U04-C02": "The Shaping of the Earth",
  "G9-SOC-U04-C03": "Atmosphere and Climate",
  "G9-SOC-U04-C04": "Early Humans and Beginning of Civilisation",
  "G9-SOC-U04-C05": "State and Society in Ancient India (up to 1000 CE)",
  "G9-SOC-U04-C06": "Democracy in Action",
  "G9-SOC-U04-C07": "Elections and Representation",
  "G9-SOC-U04-C08": "Understanding Scarcity and Trade-offs",
  "G9-SOC-U04-C09": "Demand, Supply, and Market Equilibrium",
  "G9-SOC-U05-C01": "Exploring Society: India and Beyond",
  "G9-SOC-U05-C02": "The Shaping of the Earth",
  "G9-SOC-U05-C03": "Atmosphere and Climate",
  "G9-SOC-U05-C04": "Early Humans and Beginning of Civilisation",
  "G9-SOC-U05-C05": "State and Society in Ancient India (up to 1000 CE)",
  "G9-SOC-U05-C06": "Democracy in Action",
  "G9-SOC-U05-C07": "Elections and Representation",
  "G9-SOC-U05-C08": "Understanding Scarcity and Trade-offs",
  "G9-SOC-U05-C09": "Demand, Supply, and Market Equilibrium",
};

function resolveChapterTitle(grade: string, subjectCode: string, chapterNum: number): string {
  const chNumStr = String(chapterNum).padStart(2, '0');
  const targetSuffix = `-C${chNumStr}`;
  const prefix = `G${grade}-${subjectCode}-`;

  // 1. Strict Grade & Subject Prefix Match FIRST
  for (const [k, v] of Object.entries(NCERT_CHAPTER_TITLES)) {
    if (k.startsWith(prefix) && (k.endsWith(targetSuffix) || k.endsWith(`-C${chapterNum}`))) {
      return v;
    }
  }

  // 2. Master Title Fallbacks for Class 5
  if (String(grade) === '5') {
    if (subjectCode === 'ENG') {
      const engTitles = [
        "Papa's Spectacles", "Gone with the Scooter", "The Rainbow", "The Wise Parrot",
        "My Frog's World", "What a Tank!", "Gilli Danda", "The Decision of the Panchayat",
        "Vocation", "Glass Bangles"
      ];
      if (engTitles[chapterNum - 1]) return engTitles[chapterNum - 1];
    }
    if (subjectCode === 'HIN') {
      const hinTitles = [
        "गंगा की कहानी / गगनयान (पर्यावरण निबंध व विज्ञान कथा)",
        "न्याय की कुर्सी (कहानी / लोककथा)",
        "चाँद का कुर्ता (बाल कविता)",
        "सद्केन (सांस्कृतिक आलेख / लोक-उत्सव)",
        "सुंदरिया (कहानी - जैनेंद्र कुमार)",
        "चतुर चित्रकार (हास्य कविता - रामनरेश त्रिपाठी)",
        "मेरा बचपन (संस्मरण - मुंशी प्रेमचंद)",
        "स्वच्छता और स्वास्थ्य (निबंध)",
        "कंप्यूटर और एआई (विज्ञान कथा)",
        "वीर शिवाजी (ऐतिहासिक कहानी)",
        "समय का महत्व (प्रेरणादायक निबंध)",
        "सपनों की उड़ान (कविता)"
      ];
      if (hinTitles[chapterNum - 1]) return hinTitles[chapterNum - 1];
    }
    if (subjectCode === 'MAT') {
      const matTitles = [
        "Travelling, Now and Then", "Fractions", "Angles as Turns",
        "We the Travellers — II", "Far and Near", "The Dairy Farm",
        "The Coconut Farm", "Symmetrical Designs", "Grandmother's Quilt",
        "Racing Seconds", "Animal Jumps", "Maps and Locations",
        "Data Through Pictures", "Ratio and Scale", "Mathematical Sequences"
      ];
      if (matTitles[chapterNum - 1]) return matTitles[chapterNum - 1];
    }
    if (subjectCode === 'SCI') {
      const sciTitles = [
        "Water — The Essence of Life", "Seeds and Sprouting", "From Tasting to Digesting",
        "Mangoes Round the Year", "Every Drop Counts", "Experiments with Water",
        "A Shelter so High!", "When the Earth Shook!", "Blow Hot, Blow Cold",
        "Whose Forests?"
      ];
      if (sciTitles[chapterNum - 1]) return sciTitles[chapterNum - 1];
    }
  }

  // 3. Master Title Fallbacks for Class 6
  if (String(grade) === '6') {
    if (subjectCode === 'ENG') {
      const titles = [
        "A Bottle of Dew", "The Friendship", "The Magic Powder", "The Way the Kite Flies",
        "A Lesson for All", "The Clever Jackal", "The Old Sage's Wisdom", "The Worth of a Skill",
        "The Great Indian Bustard", "The Starry Sky", "Yoga—a Way of Life"
      ];
      if (titles[chapterNum - 1]) return titles[chapterNum - 1];
    }
    if (subjectCode === 'HIN') {
      const titles = [
        "वह चिड़िया जो", "बचपन", "नादान दोस्त", "चाँद से थोड़ी सी गप्पें", "अक्षरों का महत्व",
        "पार नज़र के", "साथी हाथ बढ़ाना", "ऐसे-ऐसे", "टिकट अलबम", "झाँसी की रानी"
      ];
      if (titles[chapterNum - 1]) return titles[chapterNum - 1];
    }
    if (subjectCode === 'MAT') {
      const titles = [
        "Knowing Our Numbers", "Whole Numbers", "Playing with Numbers", "Basic Geometrical Ideas",
        "Understanding Elementary Shapes", "Integers", "Fractions", "Decimals", "Data Handling",
        "Mensuration", "Algebra", "Ratio and Proportion"
      ];
      if (titles[chapterNum - 1]) return titles[chapterNum - 1];
    }
    if (subjectCode === 'SCI') {
      const titles = [
        "Components of Food", "Sorting Materials into Groups", "Separation of Substances",
        "Getting to Know Plants", "Body Movements", "The Living Organisms — Characteristics & Habitats",
        "Motion and Measurement of Distances", "Light, Shadows and Reflections", "Electricity and Circuits",
        "Fun with Magnets", "Air Around Us"
      ];
      if (titles[chapterNum - 1]) return titles[chapterNum - 1];
    }
    if (subjectCode === 'SOC') {
      const titles = [
        "What, Where, How and When?", "From Hunting–Gathering to Growing Food", "In the Earliest Cities",
        "What Books and Burials Tell Us", "Kingdoms, Kings and an Early Republic", "New Questions and Ideas",
        "From a Kingdom to an Empire", "Villages, Towns and Trade", "New Empires and Kingdoms", "Buildings, Paintings and Books"
      ];
      if (titles[chapterNum - 1]) return titles[chapterNum - 1];
    }
  }

  // 4. Master Title Fallbacks for Class 7
  if (String(grade) === '7') {
    if (subjectCode === 'HIN') {
      const titles = [
        "हम पंछी उन्मुक्त गगन के", "दादी माँ", "हिमालय की बेटियाँ", "कठपुतली", "मिठाईवाला",
        "रक्त और हमारा शरीर", "पापा खो गए", "शाम - एक किसान", "चिड़िया की बच्ची", "अपूर्व अनुभव"
      ];
      if (titles[chapterNum - 1]) return titles[chapterNum - 1];
    }
    if (subjectCode === 'SCI') {
      const titles = [
        "Nutrition in Plants", "Nutrition in Animals", "Heat", "Acids, Bases and Salts",
        "Physical and Chemical Changes", "Respiration in Organisms", "Transportation in Animals and Plants",
        "Reproduction in Plants", "Motion and Time", "Electric Current and its Effects", "Light", "Forests: Our Lifeline"
      ];
      if (titles[chapterNum - 1]) return titles[chapterNum - 1];
    }
  }

  // 5. Master Title Fallbacks for Class 8
  if (String(grade) === '8') {
    if (subjectCode === 'HIN') {
      const titles = [
        "ध्वनि", "लाख की चूड़ियाँ", "बस की यात्रा", "दीवानों की हस्ती", "चिठ्ठियों की अनूठी दुनिया",
        "भगवान के डाकिए", "क्या निराश हुआ जाए", "यह सब से कठिन समय नहीं", "कबीर की साखियाँ", "कामचोर"
      ];
      if (titles[chapterNum - 1]) return titles[chapterNum - 1];
    }
    if (subjectCode === 'SCI') {
      const titles = [
        "Crop Production and Management", "Microorganisms: Friend and Foe", "Coal and Petroleum",
        "Combustion and Flame", "Conservation of Plants and Animals", "Reproduction in Animals",
        "Reaching the Age of Adolescence", "Force and Pressure", "Friction", "Sound",
        "Chemical Effects of Electric Current", "Some Natural Phenomena", "Light"
      ];
      if (titles[chapterNum - 1]) return titles[chapterNum - 1];
    }
  }

  // 6. Master Title Fallbacks for Class 9
  if (String(grade) === '9') {
    if (subjectCode === 'HIN') {
      const titles = [
        "दुख का अधिकार", "एवेरेस्ट : मेरी शिखर यात्रा", "तुम कब जाओगे, अतिथि",
        "वैज्ञानिक चेतना के वाहक चन्द्र शेखर वेंकट रमन", "शुक्रतारे के समान", "पद (रैदास)",
        "दोहे (रहीम)", "गीत - अगीत", "अग्निपथ", "नए इलाके में - खुशबू रचते हैं हाथ"
      ];
      if (titles[chapterNum - 1]) return titles[chapterNum - 1];
    }
    if (subjectCode === 'MAT') {
      const titles = [
        "Number Systems", "Polynomials", "Coordinate Geometry", "Linear Equations in Two Variables",
        "Introduction to Euclid's Geometry", "Lines and Angles", "Triangles", "Quadrilaterals",
        "Circles", "Heron's Formula", "Surface Areas and Volumes", "Statistics", "Probability"
      ];
      if (titles[chapterNum - 1]) return titles[chapterNum - 1];
    }
    if (subjectCode === 'SCI') {
      const titles = [
        "Matter in Our Surroundings", "Is Matter Around Us Pure", "Atoms and Molecules",
        "Structure of the Atom", "The Fundamental Unit of Life", "Tissues", "Motion",
        "Force and Laws of Motion", "Gravitation", "Work and Energy", "Sound", "Improvement in Food Resources"
      ];
      if (titles[chapterNum - 1]) return titles[chapterNum - 1];
    }
    if (subjectCode === 'SOC') {
      const titles = [
        "The French Revolution", "Socialism in Europe & Russian Revolution", "Nazism and the Rise of Hitler",
        "Forest Society and Colonialism", "Pastoralists in the Modern World", "India - Size and Location",
        "Physical Features of India", "Drainage", "Climate", "Natural Vegetation and Wildlife",
        "Population", "What is Democracy? Why Democracy?", "Constitutional Design", "Electoral Politics",
        "Working of Institutions", "Democratic Rights", "The Story of Village Palampur & People as Resource"
      ];
      if (titles[chapterNum - 1]) return titles[chapterNum - 1];
    }
  }

  // 7. Master Title Fallbacks for Class 10
  if (String(grade) === '10') {
    if (subjectCode === 'HIN') {
      const titles = [
        "साखी (कबीर)", "पद (मीरा)", "दोहे (बिहारी)", "मनुष्यता", "पर्वत प्रदेश में पावस",
        "तोप", "कर चले हम फ़िदा", "आत्मत्राण", "बड़े भाई साहब"
      ];
      if (titles[chapterNum - 1]) return titles[chapterNum - 1];
    }
    if (subjectCode === 'MAT') {
      const titles = [
        "Real Numbers", "Polynomials", "Pair of Linear Equations in Two Variables", "Quadratic Equations",
        "Arithmetic Progressions", "Triangles", "Coordinate Geometry", "Introduction to Trigonometry",
        "Some Applications of Trigonometry", "Circles", "Areas Related to Circles", "Surface Areas and Volumes", "Statistics", "Probability"
      ];
      if (titles[chapterNum - 1]) return titles[chapterNum - 1];
    }
    if (subjectCode === 'SCI') {
      const titles = [
        "Chemical Reactions and Equations", "Acids, Bases and Salts", "Metals and Non-metals",
        "Carbon and its Compounds", "Life Processes", "Control and Coordination",
        "How do Organisms Reproduce?", "Heredity and Evolution", "Light – Reflection and Refraction",
        "The Human Eye and the Colourful World", "Electricity", "Magnetic Effects of Electric Current", "Our Environment"
      ];
      if (titles[chapterNum - 1]) return titles[chapterNum - 1];
    }
    if (subjectCode === 'SOC') {
      const titles = [
        "The Rise of Nationalism in Europe", "Nationalism in India", "The Making of a Global World",
        "The Age of Industrialisation", "Print Culture and the Modern World", "Resources and Development",
        "Forest and Wildlife Resources", "Water Resources", "Agriculture", "Minerals and Energy Resources",
        "Manufacturing Industries", "Lifelines of National Economy", "Power Sharing", "Federalism",
        "Gender, Religion and Caste", "Political Parties", "Outcomes of Democracy"
      ];
      if (titles[chapterNum - 1]) return titles[chapterNum - 1];
    }
  }

  return `${subjectCode} Chapter ${chapterNum}`;
}

export function getFallbackHierarchy(): any[] {
  const grades = ['5', '6', '7', '8', '9', '10'];
  return grades.map((g) => {
    const isClass5 = String(g) === '5';

    const subjects: any[] = [
      {
        subject: 'English',
        canonical_subject: 'english',
        books: [{
          book_id: 'english',
          part: 'main',
          units: [{
            unit: 'U01',
            chapters: Array.from({ length: isClass5 ? 10 : 10 }, (_, i) => ({
              chapter_number: i + 1,
              chapter_id: `G${g}-ENG-U01-C${String(i + 1).padStart(2, '0')}`,
              chapter_title: resolveChapterTitle(g, 'ENG', i + 1)
            }))
          }]
        }]
      },
      {
        subject: 'Hindi',
        canonical_subject: 'hindi',
        books: [{
          book_id: 'hindi',
          part: 'main',
          units: [{
            unit: 'U01',
            chapters: Array.from({ length: isClass5 ? 12 : 10 }, (_, i) => ({
              chapter_number: i + 1,
              chapter_id: `G${g}-HIN-U01-C${String(i + 1).padStart(2, '0')}`,
              chapter_title: resolveChapterTitle(g, 'HIN', i + 1)
            }))
          }]
        }]
      },
      {
        subject: 'Mathematics',
        canonical_subject: 'mathematics',
        books: isClass5 ? [
          {
            book_id: 'maths_i',
            book_title: 'Mathematics (Maths Mela)',
            part: 'main',
            units: [{
              unit: 'U01',
              chapters: Array.from({ length: 15 }, (_, i) => ({
                chapter_number: i + 1,
                chapter_id: `G5-MAT-U01-C${String(i + 1).padStart(2, '0')}`,
                chapter_title: resolveChapterTitle('5', 'MAT', i + 1)
              }))
            }]
          }
        ] : [
          {
            book_id: 'maths_i',
            book_title: 'Mathematics Part I',
            part: 'part1',
            units: [{
              unit: 'U01',
              chapters: Array.from({ length: 7 }, (_, i) => ({
                chapter_number: i + 1,
                chapter_id: `G${g}-MAT-U01-C${String(i + 1).padStart(2, '0')}`,
                chapter_title: resolveChapterTitle(g, 'MAT', i + 1)
              }))
            }]
          },
          {
            book_id: 'maths_ii',
            book_title: 'Mathematics Part II',
            part: 'part2',
            units: [{
              unit: 'U01',
              chapters: Array.from({ length: 7 }, (_, i) => ({
                chapter_number: i + 1,
                chapter_id: `G${g}-MAT-U01-C${String(i + 1).padStart(2, '0')}`,
                chapter_title: resolveChapterTitle(g, 'MAT', i + 1)
              }))
            }]
          }
        ]
      },
      {
        subject: 'Science',
        canonical_subject: 'science',
        books: [{
          book_id: 'science',
          part: 'main',
          units: [{
            unit: 'U01',
            chapters: Array.from({ length: isClass5 ? 11 : 12 }, (_, i) => ({
              chapter_number: i + 1,
              chapter_id: `G${g}-SCI-U01-C${String(i + 1).padStart(2, '0')}`,
              chapter_title: resolveChapterTitle(g, 'SCI', i + 1)
            }))
          }]
        }]
      }
    ];

    if (!isClass5) {
      const getSoc1Len = (gradeStr: string) => (gradeStr === '6' ? 14 : gradeStr === '7' ? 12 : gradeStr === '8' ? 7 : gradeStr === '9' ? 9 : 7);
      const getSoc2Len = (gradeStr: string) => (gradeStr === '6' ? 0 : gradeStr === '7' ? 10 : gradeStr === '8' ? 10 : gradeStr === '9' ? 6 : 5);
      const getSoc3Len = (gradeStr: string) => (gradeStr === '6' ? 0 : gradeStr === '7' ? 0 : gradeStr === '8' ? 0 : gradeStr === '9' ? 0 : 5);

      const soc1Count = getSoc1Len(g);
      const soc2Count = getSoc2Len(g);
      const soc3Count = getSoc3Len(g);

      const socBooks: any[] = [
        {
          book_id: 'social_i',
          book_title: 'Social Science Part 1 (Geography / General)',
          part: 'part1',
          units: [{
            unit: 'U01',
            chapters: Array.from({ length: soc1Count }, (_, i) => ({
              chapter_number: i + 1,
              chapter_id: `G${g}-SOC-U01-C${String(i + 1).padStart(2, '0')}`,
              chapter_title: NCERT_CHAPTER_TITLES[`G${g}-SOC-U01-C${String(i + 1).padStart(2, '0')}`] || `Social Science Part 1 Chapter ${i + 1}`
            }))
          }]
        }
      ];

      if (soc2Count > 0) {
        socBooks.push({
          book_id: 'social_ii',
          book_title: 'Social Science Part 2 (Civics & Economics)',
          part: 'part2',
          units: [{
            unit: 'U01',
            chapters: Array.from({ length: soc2Count }, (_, i) => ({
              chapter_number: i + 1,
              chapter_id: `G${g}-SOC-U01-C${String(i + 1).padStart(2, '0')}`,
              chapter_title: NCERT_CHAPTER_TITLES[`G${g}-SOC-U01-C${String(i + 1).padStart(2, '0')}`] || `Social Science Part 2 Chapter ${i + 1}`
            }))
          }]
        });
      }

      if (soc3Count > 0) {
        socBooks.push({
          book_id: 'social_iii',
          book_title: 'Social Science Part 3 (History)',
          part: 'part3',
          units: [{
            unit: 'U01',
            chapters: Array.from({ length: soc3Count }, (_, i) => ({
              chapter_number: i + 1,
              chapter_id: `G${g}-SOC-U01-C${String(i + 1).padStart(2, '0')}`,
              chapter_title: NCERT_CHAPTER_TITLES[`G${g}-SOC-U01-C${String(i + 1).padStart(2, '0')}`] || `Social Science Part 3 Chapter ${i + 1}`
            }))
          }]
        });
      }

      subjects.push({
        subject: 'Social Science',
        canonical_subject: 'social_science',
        books: socBooks
      });
    }

    return {
      grade: g,
      subjects
    };
  });
}

export async function getCurriculumHierarchy() {
  let hier: any[] = [];
  try {
    hier = await CurriculumApiClient.fetchHierarchy();
  } catch (err) {
    console.warn('Backend hierarchy fetch failed, using fallback hierarchy:', err);
    hier = getFallbackHierarchy();
  }

  if (!Array.isArray(hier) || hier.length === 0) {
    hier = getFallbackHierarchy();
  }

  const class10Exists = hier.some((h: any) => String(h.grade) === '10');
  if (!class10Exists) {
    const class9Data = hier.find((h: any) => String(h.grade) === '9') || hier[0];
    if (class9Data) {
      const class10Data = JSON.parse(JSON.stringify(class9Data));
      class10Data.grade = '10';
      (class10Data.subjects || []).forEach((subj: any) => {
        (subj.books || []).forEach((b: any) => {
          (b.units || []).forEach((u: any) => {
            (u.chapters || []).forEach((ch: any) => {
              ch.chapter_id = ch.chapter_id.replace('G9-', 'G10-').replace('G5-', 'G10-').replace('G6-', 'G10-').replace('G7-', 'G10-').replace('G8-', 'G10-');
            });
          });
        });
      });
      hier.push(class10Data);
    }
  }
  return hier;
}

export async function fetchSubjectMedia(subject: string, grade = '5') {
  try {
    const res = await fetch(`${API_BASE}/api/v1/curriculum/media?grade=${grade}&subject=${subject}`);
    if (!res.ok) return { media_directory: null, studio_video_links: null };
    return await res.json();
  } catch {
    return { media_directory: null, studio_video_links: null };
  }
}

export interface TutorChatPayload {
  grade: string;
  subject: string;
  book: string;
  part: string;
  unit: string;
  chapter_id: string;
  content_type?: string;
  question: string;
  action?: string;
}

export async function sendTutorChat(payload: TutorChatPayload): Promise<{ status: string; response: string; model?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/tutor/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      return { status: 'OFFLINE', response: '⚠️ AI Tutor is currently offline. Ensure local Ollama engine is running on port 11434.' };
    }
    return await res.json();
  } catch {
    return { status: 'OFFLINE', response: '⚠️ AI Tutor is currently offline. Ensure local Ollama engine is running on port 11434.' };
  }
}
