// Public demonstration credentials are not a MongoDB account or a real JWT session.
export const DEMO_EMAIL = 'demo@pipelineos.example';
export const DEMO_PASSWORD = 'PipelineDemo!2026';
const DEMO_KEY = 'pipelineos-public-demo';
export const isDemoEmail = (email: string) => email.trim().toLowerCase() === DEMO_EMAIL;
export const signInDemo = (email: string, password: string) => {
  if (!isDemoEmail(email) || password !== DEMO_PASSWORD) return false;
  sessionStorage.setItem(DEMO_KEY, '1');
  return true;
};
export const hasDemoSession = () => sessionStorage.getItem(DEMO_KEY) === '1';
export const signOutDemo = () => sessionStorage.removeItem(DEMO_KEY);
