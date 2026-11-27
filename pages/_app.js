import '../styles/globals.css';
import Link from 'next/link';
import Script from 'next/script';

export default function App({ Component, pageProps }) {
  return (
    <>
      <nav className="navbar">
        <Link href="/" className="brand-logo">
          SwiftPostal Logistics <span className="brand-tag">Express</span>
        </Link>
        <div className="nav-links">
          <Link href="/">Track Shipment</Link>
          <Link href="/admin">Admin Portal</Link>
        </div>
      </nav>

      <main className="container">
        <Component {...pageProps} />
      </main>

      <footer className="footer">
        &copy; {new Date().getFullYear()} SwiftPostal Logistics. All rights reserved.
      </footer>

      <Script id="smartsupp-chat" strategy="afterInteractive">
        {`
          var _smartsupp = _smartsupp || {};
          _smartsupp.key = '02f859ca4902c396a0bc2be253d8ac6ea6ede8be';
          window.smartsupp||(function(d) {
            var s,c,o=smartsupp=function(){ o._.push(arguments)};o._=[];
            s=d.getElementsByTagName('script')[0];c=d.createElement('script');
            c.type='text/javascript';c.charset='utf-8';c.async=true;
            c.src='https://www.smartsuppchat.com/loader.js?';s.parentNode.insertBefore(c,s);
          })(document);
        `}
      </Script>
    </>
  );
}
