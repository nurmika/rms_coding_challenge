describe('Simple Books API Tests', () => {
  const baseUrl = 'https://simple-books-api.click'

  it('API calls', ()=> {
    cy.request(baseUrl).then((response) => {
      expect(response).property('status').to.equal(200)
      expect(response).property('body').to.contain({
        message:"Welcome to the Simple Books API."
      })
    })
    cy.request(`${baseUrl}/status`).then((response) => {
      expect(response).property('status').to.equal(200)
      expect(response).property('body').to.contain({
        status: "OK"
      })
    })
  })
})