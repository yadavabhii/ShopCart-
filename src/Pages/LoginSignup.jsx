import React from 'react';
import { Link } from 'react-router-dom';
export default function LoginSignup() {
  return <main className="sc-checkout"><section className="sc-panel"><h1>Guest shopping</h1><p>Account login is not enabled in this test version. You can order without signing in.</p><Link className="sc-primary" to="/">Start shopping</Link></section></main>;
}
