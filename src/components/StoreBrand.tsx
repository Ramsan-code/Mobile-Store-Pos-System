import counterLogo from '../assets/brand/counter-logo.webp';

export const storeName = 'Gunam Mobile';
export { counterLogo };

export default function StoreBrand() {
  return <div className="store-brand">
    <img src={counterLogo} width="75" height="51" alt="" />
    <div><strong>{storeName}</strong><span>Point of sale</span></div>
  </div>;
}
