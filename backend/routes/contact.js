const express = require('express');

module.exports = ({ models, transporter }) => {
  const router = express.Router();

  router.post('/api/contact', async (req, res) => {
    try {
      const { name, email, message } = req.body;

      if (!name || !email || !message) {
        return res.status(400).json({ error: 'All fields required' });
      }

      await models.Contact.create({ name, email, message });

      if (transporter) {
        await transporter.sendMail({
          from: '"Fine Dine" <no-reply@finedine.com>',
          to: email,
          subject: 'We received your message – Fine Dine',
          html: `
            <h3>Hello ${name},</h3>
            <p>Thank you for contacting <b>Fine Dine</b>.</p>
            <p>We have received your message and will get back to you shortly.</p>
            <hr/>
            <p><b>Your message:</b></p>
            <p>${message}</p>
            <br/>
            <p>Regards,<br/>Fine Dine Team</p>
          `,
        });
      }

      res.json({ ok: true });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Contact submission failed' });
    }
  });

  return router;
};
