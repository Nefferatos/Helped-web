import { Clock, Facebook, Mail, MapPin, MessageCircle, Phone, Youtube } from "lucide-react";
import { FaTiktok } from "react-icons/fa6";
import { Link } from "react-router-dom";

const footerLinks = [
  { label: "Home", to: "/" },
  { label: "Search Maids", to: "/search-maids/" },
  { label: "Hiring Guide", to: "/maid-hiring-guide/" },
  { label: "Darjeeling & Indian Helpers", to: "/darjeeling-maids-singapore/" },
  { label: "Elderly Care Helpers", to: "/services/elderly-care/" },
  { label: "Infant Care Helpers", to: "/services/infant-care/" },
  { label: "Child Care Helpers", to: "/services/kid-care/" },
  { label: "Housekeeping Helpers", to: "/services/housekeeping/" },
  { label: "About Us", to: "/about/" },
  { label: "Agency", to: "/agency/" },
  { label: "Enquiry", to: "/enquiry2/" },
  { label: "FAQ", to: "/faq/" },
];

const PublicSiteFooter = () => (
  <footer className="psf-footer">
    <style>{`
      .psf-footer{position:relative;z-index:2;isolation:isolate;background:#0B1F25!important;color:#fff;padding:58px 0 0;font-family:'Inter',sans-serif;border-top:4px solid #FCD34D}
      .psf-inner{max-width:1600px;margin:0 auto;padding:0 32px}
      .psf-grid{display:grid;grid-template-columns:minmax(220px,1.2fr) minmax(340px,1.55fr) minmax(270px,1.25fr) minmax(230px,1.15fr) minmax(145px,.7fr);gap:clamp(22px,2vw,36px);margin-bottom:44px}
      .psf-brand{font-family:'Playfair Display',Georgia,serif;font-size:16px;margin:0 0 12px}
      .psf-copy{font-size:16px;color:rgba(255,255,255,.68);line-height:1.7;margin:0}
      .psf-heading{font-size:16px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;margin:0 0 16px;color:#FCD34D}
      .psf-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px;font-size:16px;line-height:1.6}
      .psf-quick-links{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:20px;row-gap:10px}
      .psf-link{color:#fff;text-decoration:none;transition:color .15s}
      .psf-link:hover{color:#FCD34D}
      .psf-contact{display:flex;align-items:flex-start;gap:8px}
      .psf-icon{color:#FCD34D;flex:none;margin-top:2px}
      .psf-socials{display:flex;gap:10px}
      .psf-social{width:38px;height:38px;border-radius:9px;border:1.5px solid rgba(255,255,255,.2);display:flex;align-items:center;justify-content:center;color:#fff;text-decoration:none;transition:all .18s}
      .psf-social--facebook{color:#60A5FA}
      .psf-social--facebook:hover{color:#fff;background:#1877F2;border-color:#1877F2;transform:translateY(-2px)}
      .psf-social--tiktok:hover{color:#061D26;background:#FCD34D;border-color:#FCD34D;transform:translateY(-2px)}
      .psf-social--youtube{color:#FF4D4D}
      .psf-social--youtube:hover{color:#fff;background:#FF0000;border-color:#FF0000;transform:translateY(-2px)}
      .psf-bottom{border-top:1px solid rgba(255,255,255,.1);padding:20px 0;text-align:center}
      .psf-bottom p{font-size:16px;color:rgba(255,255,255,.72);margin:0;width:100%}
      @media(max-width:1350px){.psf-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:30px}.psf-quick-links-group{grid-column:span 2}}
      @media(max-width:900px){.psf-grid{grid-template-columns:1fr 1fr 1fr;gap:30px}.psf-quick-links{grid-template-columns:1fr}}
      @media(max-width:600px){.psf-footer{padding-top:44px}.psf-grid{grid-template-columns:1fr 1fr;gap:28px 20px}.psf-grid>div:first-child{grid-column:1/-1}.psf-bottom{align-items:flex-start;flex-direction:column}}
      @media(max-width:420px){.psf-grid{grid-template-columns:1fr}.psf-quick-links-group{grid-column:auto}}
    `}</style>
    <div className="psf-inner">
      <div className="psf-grid">
        <div>
          <h4 className="psf-brand">AT THE AGENCY <span style={{ fontSize: 13, fontFamily: "'Inter',sans-serif", fontWeight: 500 }}>(formerly Rinzin Agency)</span></h4>
          <p className="psf-copy" style={{ marginBottom: 8 }}>Business name: AT THE AGENCY</p>
          <p className="psf-copy">Matching trusted domestic professionals with Singapore families since 2009.</p>
        </div>
        <div className="psf-quick-links-group">
          <h5 className="psf-heading">Quick Links</h5>
          <ul className="psf-list psf-quick-links">
            {footerLinks.map((item) => <li key={item.to}><Link className="psf-link" to={item.to}>{item.label}</Link></li>)}
          </ul>
        </div>
        <div>
          <h5 className="psf-heading">Contact Us</h5>
          <ul className="psf-list">
            <li className="psf-contact"><MapPin className="psf-icon" size={16}/><span>118 Aljunied Avenue 2, #03-104<br/>Singapore 380118</span></li>
            <li className="psf-contact"><Mail className="psf-icon" size={16}/><a className="psf-link" href="mailto:enquiries.j1@gmail.com">enquiries.j1@gmail.com</a></li>
            <li className="psf-contact"><Phone className="psf-icon" size={16}/><a className="psf-link" href="tel:+6580730757">+65 8073 0757</a></li>
          </ul>
        </div>
        <div>
          <h5 className="psf-heading">Opening Hours</h5>
          <ul className="psf-list">
            <li className="psf-contact"><Clock className="psf-icon" size={16}/><span>Mon to Sun: 11:00am to 11:00pm</span></li>
            <li className="psf-contact"><MessageCircle className="psf-icon" size={16}/><span>Other hours by mobile. Please SMS if urgent.</span></li>
          </ul>
        </div>
        <div>
          <h5 className="psf-heading">Follow Us</h5>
          <div className="psf-socials">
            <a href="https://www.facebook.com/share/1Bi1dLHTQw/" target="_blank" rel="noopener noreferrer" className="psf-social psf-social--facebook" aria-label="Follow us on Facebook"><Facebook size={18}/></a>
            <a href="https://www.tiktok.com/@atagency.maid.sol?_r=1&_t=ZS-98H4zr4nZ4s" target="_blank" rel="noopener noreferrer" className="psf-social psf-social--tiktok" aria-label="Follow us on TikTok"><FaTiktok size={17}/></a>
            <a href="https://www.youtube.com/@atagencymaidsolutions?si=lNyfLWv6k6dcsKSK" target="_blank" rel="noopener noreferrer" className="psf-social psf-social--youtube" aria-label="Follow us on YouTube"><Youtube size={18}/></a>
          </div>
        </div>
      </div>
      <div className="psf-bottom">
        <p>© 2026 AT The Agency (formerly Rinzin Agency). All rights reserved.</p>
      </div>
    </div>
  </footer>
);

export default PublicSiteFooter;
