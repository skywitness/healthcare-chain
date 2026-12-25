// Labels for cancer, disease and gene pages.
export const CANCER_GROUPS: Record<string, string> = {
  'head-neck': '頭頸', 'brain-eye': '腦與眼睛', chest: '胸腔', digestive: '消化道與肝膽胰', 'breast-women': '乳房與婦科', 'urinary-men': '泌尿與男性生殖', 'blood-lymph': '血液與淋巴',
  'bone-soft': '骨頭與軟組織', skin: '皮膚', endocrine: '內分泌', childhood: '兒童', other: '其他',
};
export const DISEASE_GROUPS: Record<string, string> = {
  'heart-vessel': '心臟與血管', 'lung-airway': '肺與呼吸道', digestive: '胃腸', 'liver-gall-pancreas': '肝膽胰', 'metabolic-hormone': '代謝與內分泌', 'kidney-urinary': '腎臟與泌尿', 'brain-nerve': '腦與神經', mental: '心理與精神', infection: '感染',
  'immune-joint': '免疫與關節', blood: '血液', 'bone-muscle': '骨骼與肌肉', skin: '皮膚', eye: '眼睛', 'ear-nose-throat': '耳鼻喉', 'mouth-teeth': '口腔與牙齒', women: '婦科', men: '男性', 'pregnancy-newborn': '懷孕與新生兒', 'genetic-rare': '遺傳與罕見疾病', allergy: '過敏', 'injury-poison': '傷害與中毒',
};
export const groupLabel = (g: string, kind: 'cancer' | 'disease') => (kind === 'cancer' ? CANCER_GROUPS : DISEASE_GROUPS)[g] ?? g;

export const TREATMENTS: Record<string, { label: string; /** 24 × 24 line drawing */ icon: string }> = {
  surgery: { label: '手術', icon: 'M3 21 13 11M13 11l5-7a2.500 2.500 0 0 1 3 3l-6 6-3.500.500zM3 21h7' },
  radiation: { label: '放射線', icon: 'M12 2v6M8 3.500l2 5M16 3.500l-2 5M12 22a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 17h.01' },
  chemo: { label: '化學治療', icon: 'M8 2h8v7a4 4 0 0 1-8 0zM8 6h8M12 13v4M12 17c-4 0-4 5 0 5M12 2V1' },
  hormone: { label: '荷爾蒙治療', icon: 'M12 3l5 3v6l-5 3-5-3V6zM12 15v3M12 18l4 2.500M12 18l-4 2.500' },
  targeted: { label: '標靶治療', icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01M12 1v4M12 19v4M1 12h4M19 12h4' },
  immuno: { label: '免疫治療', icon: 'M12 2l8 3v6c0 5-3.500 9-8 11-4.500-2-8-6-8-11V5zM12 8v7M8.500 11.500h7' },
  adc: { label: '抗體藥物複合體', icon: 'M12 22v-9M12 13 5 5M12 13l7-8M8.500 6 6 8.500M15.500 6 18 8.500M7 16h.01M17 16h.01M8 20h.01M16 20h.01' },
  cell: { label: '細胞治療', icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM13 15a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM7.500 9h.01M8 15h.01M16 17h.01' },
  gene: { label: '基因治療', icon: 'M7 2c0 7 10 7 10 13s0 5 0 7M17 2c0 7-10 7-10 13s0 5 0 7M8 5h8M8 19h8M9.500 9h5M9.500 14.500h5' },
  radioligand: { label: '放射性藥物', icon: 'M12 13.500a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zM12 3c2.500 0 4 4 4 9s-1.500 9-4 9-4-4-4-9 1.500-9 4-9zM4.500 7.500C6 5.500 10.500 6.500 14.500 9s7 5.500 5 7.500-5.500 1.500-9.500-1-7-6-5.500-8z' },
  transplant: { label: '移植', icon: 'M4 8h13l-3-4M20 16H7l3 4' },
  device: { label: '醫療器材', icon: 'M3 12h4l2-6 4 12 2.500-6H21' },
  drug: { label: '藥物', icon: 'M10.500 3.500a4.950 4.950 0 0 0-7 7l10 10a4.950 4.950 0 0 0 7-7zM8.500 15.500l7-7' },
  vaccine: { label: '疫苗', icon: 'M18 2l4 4M20 4l-4 4M9 7l8 8M14 10l-8.500 8.500L3 21M5.500 14.500l4 4M10 6l8 8-5.500 5.500-8-8zM10 11l1.500 1.500' },
  lifestyle: { label: '生活調整', icon: 'M13 4a1.500 1.500 0 1 0 0-.01M7 21l3-6 3 2v4M10 15l1-6 4 2 3-1M11 9 7 11v3' },
  supportive: { label: '支持與緩和照護', icon: 'M12 20S4 15 4 9.500A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500C20 15 12 20 12 20z' },
  watch: { label: '追蹤觀察', icon: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z' },
  other: { label: '其他', icon: 'M5 12h.01M12 12h.01M19 12h.01' },
};
/** six rungs on the way to patients (`at`), plus two for work that has no drug-trial phase */
export const RUNGS = 6;
export const STAGES = [
  { id: 'lab', label: '實驗室', at: 0 }, { id: 'phase1', label: '第一期', at: 1 }, { id: 'phase2', label: '第二期', at: 2 }, { id: 'phase3', label: '第三期', at: 3 }, { id: 'clinical', label: '臨床研究', at: 3 }, { id: 'review', label: '審查中', at: 4 }, { id: 'practice', label: '已在使用', at: 5 }, { id: 'new', label: '新核准', at: 5 },
] as const;
export const GENE_GROUPS: Record<string, string> = {
  cancer: '癌症', inherited: '遺傳疾病', metabolism: '代謝', brain: '腦與神經', blood: '血液', immune: '免疫', 'drug-response': '藥物反應', heart: '心臟與血管', development: '發育', infection: '感染', tool: '基因工程工具',
};
export const TOPIC_PARTS = { field: '學術領域', tech: '技術', society: '社會與制度' } as const;
