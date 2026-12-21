import essays from 'virtual:essays';

// The site's essays, newest first, read from its essays collection when it's built (scripts/essays.mjs). The prototype reads the list the
// site publishes from them instead (UADS's published-essays).
export const useWriting = () => essays;
