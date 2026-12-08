import { createContext } from 'react';

/**
 * Whether an AdminWrapper above this list already renders the status of the default catalog query.
 *
 * The gate and a list on the default query are two observers of one request, so only one of them may
 * render its failure. A list on any other query keeps rendering its own status.
 */
const CatalogGateContext = createContext(false);

export default CatalogGateContext;
