import essays from 'virtual:essays';

// Every published essay, as UADS's parts take them. Patrick's studio reads this, so the New site prototype shows the essays the site has.
export const GET = () => new Response(JSON.stringify(essays), { headers: { 'Content-Type': 'application/json' } });
