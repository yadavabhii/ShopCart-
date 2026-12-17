import React from 'react'
import './NewsLatter.css';

const NewsLatter = () => {
  return (
    <div className='newslatter '>
      <h1>Get Exclusive Offers On Your Email </h1>
      <p>Subscribe to our Newsletter and stay updated </p>
      <form className='newslatter-form'>
        <input type="email" placeholder='Enter Your Email' required />
        <button type='submit'>Subscribe</button>
      </form>
    </div>
  )
}

export default NewsLatter