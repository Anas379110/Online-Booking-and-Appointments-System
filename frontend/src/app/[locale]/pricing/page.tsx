export const metadata = {
  title: "Pricing | Rimal Studio Booking",
  description:
    "Pricing for Rimal Studio Booking by OneTech Solutions: custom per-project builds starting from $1,500.",
};

export default function PricingPage() {
  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "48px 24px" }}>
      <h1>Pricing</h1>
      <p>
        Rimal Studio Booking is delivered per project by OneTech Solutions
        (Aleppo, Syria). Each build is scoped and quoted for the individual
        business.
      </p>
      <h2>Build</h2>
      <p>
        Custom builds start from <strong>$1,500</strong>. Final pricing
        depends on scope, integrations, and languages required.
      </p>
      <h2>Support</h2>
      <p>
        An optional monthly support plan is available after launch, quoted
        per project.
      </p>
      <p>
        Contact us at{" "}
        <a href="mailto:onetechmena@proton.me">onetechmena@proton.me</a> for
        a quote.
      </p>
    </main>
  );
}
