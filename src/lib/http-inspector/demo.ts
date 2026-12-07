// Synthetic traffic only; no external requests are made by this example.
export const demoHttpXml = `<?xml version="1.0"?><items>
<item><url>https://shop.example.test/api/products</url><method>GET</method><status>200</status><mimetype>application/json</mimetype><request><![CDATA[GET /api/products HTTP/1.1
Host: shop.example.test
Accept: application/json

]]></request><response><![CDATA[HTTP/1.1 200 OK
Content-Type: application/json
Cache-Control: no-store

{"products":[{"id":1,"name":"Lab notebook","price":12}]}]]></response></item>
<item><url>https://shop.example.test/login</url><method>POST</method><status>302</status><request><![CDATA[POST /login HTTP/1.1
Host: shop.example.test
Content-Type: application/x-www-form-urlencoded

username=learner&password=example-only]]></request><response><![CDATA[HTTP/1.1 302 Found
Location: /account
Set-Cookie: session=synthetic-example; Path=/; Secure; HttpOnly; SameSite=Lax

]]></response></item>
<item><url>https://shop.example.test/api/orders</url><method>GET</method><status>500</status><mimetype>application/json</mimetype><request><![CDATA[GET /api/orders HTTP/1.1
Host: shop.example.test

]]></request><response><![CDATA[HTTP/1.1 500 Internal Server Error
Content-Type: application/json

{"error":"Example service unavailable"}]]></response></item>
<item><url>http://legacy.example.test/preferences?theme=dark</url><method>GET</method><status>200</status><mimetype>text/html</mimetype><request><![CDATA[GET /preferences?theme=dark HTTP/1.1
Host: legacy.example.test

]]></request><response><![CDATA[HTTP/1.1 200 OK
Content-Type: text/html
Set-Cookie: theme=dark; Path=/

<html><body>Example preferences</body></html>]]></response></item>
<item><url>https://api.example.test/v1/users/42?access_token=synthetic-token</url><method>GET</method><status>200</status><mimetype>application/json</mimetype><request><![CDATA[GET /v1/users/42?access_token=synthetic-token HTTP/1.1
Host: api.example.test
Origin: https://evil.example.test
Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiI0MiIsInJvbGUiOiJ1c2VyIn0.c2lnbmF0dXJl

]]></request><response><![CDATA[HTTP/1.1 200 OK
Content-Type: application/json
Server: nginx/1.18.0
Access-Control-Allow-Origin: https://evil.example.test
Access-Control-Allow-Credentials: true

{"id":42,"name":"Learner","role":"user"}]]></response></item>
<item><url>https://api.example.test/v1/users/43</url><method>GET</method><status>403</status><mimetype>application/json</mimetype><request><![CDATA[GET /v1/users/43 HTTP/1.1
Host: api.example.test
Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiI0MiIsInJvbGUiOiJ1c2VyIn0.c2lnbmF0dXJl

]]></request><response><![CDATA[HTTP/1.1 403 Forbidden
Content-Type: application/json
Server: nginx/1.18.0

{"error":"Not allowed"}]]></response></item>
<item><url>https://api.example.test/v1/cart</url><method>POST</method><status>400</status><mimetype>text/plain</mimetype><request><![CDATA[POST /v1/cart HTTP/1.1
Host: api.example.test
Content-Type: application/json

{"productId":"abc","quantity":-1}]]></request><response><![CDATA[HTTP/1.1 400 Bad Request
Content-Type: text/plain
X-Powered-By: Express 4.17.1

ValidationException: quantity must be positive
    at validate (cart.js:12)]]></response></item>
</items>`;