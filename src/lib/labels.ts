// zh-TW labels for enums on company, drug and update pages.
export const OWNERSHIP_LABELS: Record<string, string> = {
  listed: '上市公司', private: '未上市公司', subsidiary: '子公司', 'state-owned': '公營機構', nonprofit: '非營利組織',
};
export const TIMELINE_KIND: Record<string, string> = {
  founding: '成立', ipo: '上市', product: '產品', approval: '核准', trial: '試驗', deal: '合作授權', acquisition: '併購',
  funding: '募資', policy: '政策', milestone: '里程碑', other: '其他',
};
export const RELATION_LABELS: Record<string, string> = {
  parent: '母公司', supplier: '供應商', customer: '客戶', partner: '合作夥伴', competitor: '同業',
};
export const COUNTRY_LABELS: Record<string, string> = {
  TW: '台灣', US: '美國', CN: '中國', HK: '香港', JP: '日本', KR: '韓國', NL: '荷蘭', DE: '德國', FR: '法國', GB: '英國',
  CH: '瑞士', SE: '瑞典', DK: '丹麥', IE: '愛爾蘭', IT: '義大利', ES: '西班牙', BE: '比利時', IL: '以色列', IN: '印度', AU: '澳洲', SG: '新加坡', MY: '馬來西亞',
};
export const EXCHANGE_LABELS: Record<string, string> = {
  TWSE: '證交所上市', TPEx: '櫃買中心上櫃', NASDAQ: '那斯達克', NYSE: '紐約證交所', TSE: '東京證交所', KRX: '韓國證交所', KOSDAQ: 'KOSDAQ',
  HKEX: '香港交易所', SSE: '上海證交所', SZSE: '深圳證交所', STAR: '上海科創板', Euronext: '泛歐交易所', LSE: '倫敦證交所',
  XETRA: '法蘭克福證交所', SIX: '瑞士證交所', OMX: '那斯達克北歐', NSE: '印度國家證交所', ASX: '澳洲證交所', other: '其他',
};
export const CURRENCY_LABELS: Record<string, string> = {
  USD: '美元', TWD: '新台幣', JPY: '日圓', KRW: '韓元', EUR: '歐元', CNY: '人民幣', HKD: '港元', GBP: '英鎊', CHF: '瑞士法郎',
  SEK: '瑞典克朗', DKK: '丹麥克朗', INR: '印度盧比', AUD: '澳幣', ILS: '以色列謝克爾',
};

/** 百萬 → 「1,234.5 億」／「3.2 兆」／「850 萬」 */
export function amountZh(million: number): string {
  const n = (v: number) => {
    const d = v >= 100 ? 0 : v >= 10 ? 1 : 2;
    return v.toLocaleString('zh-TW', { maximumFractionDigits: d });
  };
  if (million >= 1_000_000) return `${n(million / 1_000_000)} 兆`;
  if (million >= 100) return `${n(million / 100)} 億`;
  return `${(million * 100).toLocaleString('zh-TW', { maximumFractionDigits: 0 })} 萬`;
}

export function partialDateZh(d: string): string {
  const [y, m, day] = d.split('-');
  if (day) return `${y} 年 ${Number(m)} 月 ${Number(day)} 日`;
  if (m) return `${y} 年 ${Number(m)} 月`;
  return `${y} 年`;
}
export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
