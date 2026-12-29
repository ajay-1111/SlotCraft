# Original pilot entry points

These files preserve the original hosted React layout, authentication bridge and route as references for maintaining the private pilot. Its hosting gateway established the authenticated identity. Do not expose that header-based bridge directly to the Internet. The portable build uses app/main.jsx and worker/index.mjs. It does not compile this directory or depend on the pilot host. Web and data features are shared in app/. No runtime state, opaque hosting identifiers or provider credentials are exported.
