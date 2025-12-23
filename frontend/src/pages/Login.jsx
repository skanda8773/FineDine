import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { sendOtp, verifyOtp, getCurrentUser, isLoggedIn } from "../utils/api";

export default function Login() {
  const navigate = useNavigate();
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [stage, setStage] = useState(0); // 0: enter phone, 1: enter code
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isLoggedIn()) {
      navigate("/");
    }
  }, []);

  const doSend = async () => {
    try {
      setLoading(true);
      setError("");
      await sendOtp(phone);
      setStage(1);
    } catch (e) {
      setError(e?.error || "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  const doVerify = async () => {
    try {
      setLoading(true);
      setError("");
      const user = await verifyOtp(phone, code, name);

      // redirect to pending if exists
      const pending = localStorage.getItem("df_pending_redirect");
      if (pending) {
        localStorage.removeItem("df_pending_redirect");
        navigate(pending);
      } else {
        navigate("/");
      }
    } catch (e) {
      setError(e?.error || "Failed to verify OTP");
    } finally {
      setLoading(false);
    }
  };

  const doSkip = () => {
    navigate("/");
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-left">
          <img src="/images/logo.png" alt="logo" className="login-logo" />
          <h2>Welcome to Fine Dine</h2>
          <p className="muted">Order delicious food and reserve tables in seconds.</p>

          {stage === 0 && (
            <div className="form-compact">
              <label className="label">Full name</label>
              <input
                className="phone-input"
                placeholder="Your name"
                value={name}
                maxLength={50}
                onChange={(e) => {
                  // allow letters and spaces only
                  const v = e.target.value.replace(/[^A-Za-z ]/g, "").slice(0, 50);
                  setName(v);
                }}
              />

              <label className="label">Mobile number</label>
              <div className="phone-row">
                <div className="cc">+91</div>
                <input
                  className="phone-input"
                  placeholder="99999 99999"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0,10))}
                />
              </div>

              <button
                className="btn primary"
                onClick={doSend}
                disabled={loading || phone.length < 10 || name.trim().length === 0}
              >
                {loading ? "Sending..." : "Send OTP"}
              </button>

              <button className="btn ghost" onClick={doSkip} style={{ marginTop: 8 }}>
                Skip
              </button>
            </div>
          )}

          {stage === 1 && (
            <div className="form-compact">
              <label className="label">Enter OTP</label>
              <input
                className="otp-input"
                placeholder="6-digit code"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0,6))}
              />

              <button className="btn primary" onClick={doVerify} disabled={loading || code.length < 6}>
                {loading ? "Verifying..." : "Verify & Continue"}
              </button>
            </div>
          )}

          {error && <div className="error-text">{error}</div>}
        </div>

        <div className="login-right">
            <img src="/images/login-illustration.svg" alt="food delivery illustration" />
        </div>
      </div>
    </div>
  );
}
