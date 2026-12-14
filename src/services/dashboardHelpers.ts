// Date and sales helpers used by the data hook. Pure (no React Native imports).

export const addDays = (dateStr: string, days: number): string => {
  if (!dateStr || dateStr === 'N/A') return '';
  try {
    const cleanDateStr = dateStr.substring(0, 10);
    const parts = cleanDateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const yyyy = parseInt(parts[0], 10);
    const mm = parseInt(parts[1], 10) - 1;
    const dd = parseInt(parts[2], 10);
    const date = new Date(yyyy, mm, dd);
    date.setDate(date.getDate() + days);
    const resY = date.getFullYear();
    const resM = String(date.getMonth() + 1).padStart(2, '0');
    const resD = String(date.getDate()).padStart(2, '0');
    return `${resY}-${resM}-${resD}`;
  } catch (e) {
    return dateStr;
  }
};

export const getAgeInDays = (dateStr: string): number => {
  if (!dateStr || dateStr === 'N/A') return 0;
  try {
    const cleanDateStr = dateStr.substring(0, 10);
    const parts = cleanDateStr.split('-');
    if (parts.length !== 3) return 0;
    const yyyy = parseInt(parts[0], 10);
    const mm = parseInt(parts[1], 10) - 1;
    const dd = parseInt(parts[2], 10);
    const date = new Date(yyyy, mm, dd);
    const today = new Date();
    
    date.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);
    
    const diffTime = today.getTime() - date.getTime();
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  } catch (e) {
    return 0;
  }
};

export const getLocalISODate = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const generateUUID = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};
