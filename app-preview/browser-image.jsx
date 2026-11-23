export default function BrowserImage({ unoptimized, src, ...props }) {
  return <img src={src} {...props} />;
}
